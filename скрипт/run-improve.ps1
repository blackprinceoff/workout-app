# run-improve.ps1 - supervisor for autonomous FitQuest improvement loop
# Runs the `improver` agent repeatedly, optionally continuing the SAME opencode
# session (or starting a FRESH one every iteration), until the wall-clock timer
# OR a usage budget expires. Prints progress between iterations.
#
# Iterations finish on a NATURAL point, not a hard timer: after the per-iteration
# window the agent gets a grace period to reach a green commit. WIP is NEVER
# stashed - unfinished changes stay in the tree and the next session finishes
# them first (see the iteration prompts). A checkpoint commit preserves anything
# still dirty when the run hard-stops at the global deadline.
#
# Usage:  .\скрипт\run-improve.ps1 -Minutes 60            (inside project, ~4 deep iterations)
#         .\скрипт\run-improve.ps1 -Minutes 120 -IterMinutes 15          # 2h, 15-min iterations
#         .\скрипт\run-improve.ps1 -Minutes 360 -IterMinutes 20 -Rpm 12 -MaxRequests 900
#
# Budgets (defaults sized for a Gemini free-tier plan: 15 rpm / 1000 req/day):
#   -Rpm 12              paces the upstream so the plan's rpm limit is never hit
#   -DailyReq 1000       HARD daily request cap enforced by the proxy, shared
#                        across all runs in the same day (persisted in logs/)
#   -MaxRequests 900     SOFT stop: schedule a FINAL iteration when this run has
#                        burned that many requests, then stop on a green commit
#   -MaxInputTokensK 0   optional per-day input-token budget in thousands (0=off)
#                        NOTE: 250K TPM usually does NOT bind; requests/day does.
#   -FreshSessionEvery 1 start a NEW opencode session every N iterations. A long
#                        single session grows input tokens per request roughly
#                        quadratically; fresh sessions keep context small so the
#                        token budget lasts far longer. 0 = keep the old behavior
#                        (continue one session for the whole run).
#   -FallbackModel       model to switch to automatically when the primary model
#                        hits quota / 429 / TPM limits or proxy budget
#                        (default: 'opencode/big-pickle', '' disables fallback).
#
# Throttling (default ON): the script runs proxy-throttle.cjs that paces requests
# to the upstream LLM API and enforces the budgets above. Use -NoThrottle to skip
# budgets entirely (NOT recommended).
#
# Requires: opencode in PATH, agent `.opencode/agents/improver.md`, AUTO_IMPROVE.md
param(
    [int]$Minutes = 60,
    [int]$IterMinutes = 15,
    [string]$Project = (Get-Location).Path,
    [string]$Agent = 'improver',
    [string]$SessionId = '',
    [string]$Model = 'google/gemini-3.5-flash-lite',
    [string]$FallbackModel = 'opencode/big-pickle',
    [int]$Rpm = 12,
    [int]$DailyReq = 500,
    [int]$MaxRequests = 450,
    [int]$MaxInputTokensK = 0,
    [int]$FreshSessionEvery = 1,
    [int]$Port = 4040,
    [string]$ThrottleUpstream = 'https://generativelanguage.googleapis.com/v1beta/openai',
    [switch]$NoThrottle
)

$ErrorActionPreference = 'Stop'

if (-not $env:GEMINI_API_KEY) {
    $env:GEMINI_API_KEY = [Environment]::GetEnvironmentVariable('GEMINI_API_KEY', 'User')
}
if (-not $env:GEMINI_API_KEY -and ($Model -like 'google/*') -and (-not $NoThrottle)) {
    if ($FallbackModel) {
        Write-Host "WARNING: GEMINI_API_KEY is not set - starting directly on fallback model '$FallbackModel'." -ForegroundColor Yellow
        $Model = $FallbackModel
    } else {
        Write-Host 'ERROR: GEMINI_API_KEY is not set (required by google/gemini-3.5-flash-lite).' -ForegroundColor Red
        exit 1
    }
}

if (-not (Get-Command opencode -ErrorAction SilentlyContinue)) {
    Write-Host 'ERROR: opencode not found in PATH.' -ForegroundColor Red
    exit 1
}
if (-not (Test-Path (Join-Path $Project 'AUTO_IMPROVE.md'))) {
    Write-Host "ERROR: AUTO_IMPROVE.md not found in $Project" -ForegroundColor Red
    exit 1
}

$cmd = Get-Command opencode.cmd -ErrorAction SilentlyContinue
if (-not $cmd) { $cmd = Get-Command opencode.ps1 -ErrorAction SilentlyContinue }
if (-not $cmd) { $cmd = Get-Command opencode -ErrorAction SilentlyContinue }
$opencodeExe = Join-Path (Split-Path $cmd.Source -Parent) 'node_modules\opencode-ai\bin\opencode.exe'
if (-not (Test-Path $opencodeExe)) { $opencodeExe = $cmd.Source }

$logDir = Join-Path $PSScriptRoot 'logs'
New-Item -ItemType Directory -Force -Path $logDir | Out-Null

$script:proxyProc = $null

function Start-ThrottleProxy {
    if ($NoThrottle -or ($Model -notlike 'google/*')) {
        if ($NoThrottle) {
            Write-Host 'Throttle proxy: disabled (-NoThrottle). Running at full rate, no budgets.' -ForegroundColor DarkYellow
        }
        return
    }
    if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
        Write-Host 'ERROR: node not found in PATH (needed for the throttle proxy).' -ForegroundColor Red
        exit 1
    }
    $healthUrl = "http://127.0.0.1:$Port/health"
    try {
        $h = Invoke-RestMethod -Uri $healthUrl -TimeoutSec 3 -ErrorAction Stop
        $match = ($h.rpm -eq $Rpm) -and ($h.dailyReq -eq $DailyReq) -and ($h.maxInputK -eq $MaxInputTokensK) -and ($h.upstream -eq $ThrottleUpstream)
        if ($match) {
            Write-Host "Throttle proxy already running on :$Port with matching config - reusing it." -ForegroundColor Cyan
            return
        }
        Write-Host "ERROR: throttle proxy already running on :$Port but its config does not match the requested one." -ForegroundColor Red
        Write-Host ("  running:   rpm=$($h.rpm) dailyReq=$($h.dailyReq) maxInputK=$($h.maxInputK) upstream=$($h.upstream)") -ForegroundColor Red
        Write-Host ("  requested: rpm=$Rpm dailyReq=$DailyReq maxInputK=$MaxInputTokensK upstream=$ThrottleUpstream") -ForegroundColor Red
        Write-Host ("  Kill the stale proxy (e.g. Stop-Process -Id (Get-NetTCPConnection -LocalPort $Port).OwningProcess -Force) or pass matching budgets, then re-run.") -ForegroundColor Red
        exit 1
    } catch {}

    $proxyJs = Join-Path $PSScriptRoot 'proxy-throttle.cjs'
    if (-not (Test-Path $proxyJs)) {
        Write-Host "ERROR: $proxyJs not found." -ForegroundColor Red
        exit 1
    }
    $nodeExe = (Get-Command node).Source
    $outLog = Join-Path $logDir 'proxy-throttle.out.log'
    $errLog = Join-Path $logDir 'proxy-throttle.err.log'
    $p = Start-Process -FilePath $nodeExe -ArgumentList @(
        $proxyJs, '--port', "$Port", '--rpm', "$Rpm", '--daily-req', "$DailyReq",
        '--max-input-k', "$MaxInputTokensK", '--upstream', $ThrottleUpstream
    ) `
        -WindowStyle Hidden -RedirectStandardOutput $outLog -RedirectStandardError $errLog -PassThru
    $script:proxyProc = $p

    $ready = $false
    for ($i = 0; $i -lt 30; $i++) {
        Start-Sleep -Milliseconds 500
        try {
            $resp = Invoke-WebRequest -Uri $healthUrl -UseBasicParsing -TimeoutSec 2 -ErrorAction Stop
            if ($resp.StatusCode -eq 200) { $ready = $true; break }
        } catch {}
    }
    if (-not $ready) {
        Write-Host "ERROR: throttle proxy did not become ready on :$Port." -ForegroundColor Red
        if (Test-Path $errLog) {
            (Get-Content $errLog -Tail 5 -ErrorAction SilentlyContinue) | ForEach-Object {
                Write-Host ("    P| " + $_) -ForegroundColor DarkRed
            }
        }
        Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue
        exit 1
    }
    Write-Host ("Throttle proxy up on 127.0.0.1:{0} ({1} rpm, daily hard cap {2} req, soft {3}, {4}K input). Model: {5}" -f `
        $Port, $Rpm, $DailyReq, $MaxRequests, $MaxInputTokensK, $Model) -ForegroundColor Cyan
}

Start-ThrottleProxy

$sw = [System.Diagnostics.Stopwatch]::StartNew()
$deadline = $sw.Elapsed + [TimeSpan]::FromMinutes($Minutes)
$iterCount = 0
$script:usedSession = $SessionId
$script:sessionStartIter = 0
$script:stoppedNoop = $false
$script:finalLaunched = $false
$script:activeModel = $Model
$script:usingFallback = ($FallbackModel -ne '' -and $Model -eq $FallbackModel)

$modelLabel = $script:activeModel
$fallbackLabel = if ($FallbackModel -and -not $script:usingFallback) { " (fallback: $FallbackModel)" } else { '' }
$freshLabel = if ($FreshSessionEvery -le 0) { 'same session (legacy)' } elseif ($FreshSessionEvery -eq 1) { 'fresh session per iteration' } else { "fresh session every $FreshSessionEvery iters" }
Write-Host "FitQuest auto-improve: project=$Project minutes=$Minutes iterMinutes=$IterMinutes agent=$Agent model=$modelLabel$fallbackLabel sessions=$freshLabel" -ForegroundColor Cyan

function Get-ProxyUsage {
    if ($NoThrottle -or $script:usingFallback -or ($script:activeModel -notlike 'google/*')) { return $null }
    try {
        return Invoke-RestMethod -Uri "http://127.0.0.1:$Port/usage" -TimeoutSec 5
    } catch { return $null }
}

function Test-QuotaError([string]$LogPath, [string]$ErrPath) {
    $pattern = 'exceeded your current quota|Quota exceeded|RESOURCE_EXHAUSTED|generate_content_free_tier|rate[- ]limit|Too Many Requests|\b429\b|Daily request budget exhausted|Input-token budget exhausted|proxy_budget'
    foreach ($path in @($ErrPath, $LogPath)) {
        if ($path -and (Test-Path $path)) {
            $text = Get-Content $path -Raw -ErrorAction SilentlyContinue
            if ($text -and ($text -match $pattern)) {
                return $true
            }
        }
    }
    return $false
}

function Switch-ToFallback([string]$Reason) {
    if (-not $FallbackModel -or $script:activeModel -eq $FallbackModel) {
        return $false
    }
    $prev = $script:activeModel
    $script:activeModel = $FallbackModel
    $script:usingFallback = $true
    $script:usedSession = ''
    $script:sessionStartIter = $script:iterCount
    Write-Host ("  !! {0} on '{1}' -> switching to fallback model '{2}' (fresh session)." -f $Reason, $prev, $FallbackModel) -ForegroundColor Yellow
    return $true
}

function Test-BudgetExhausted($usage) {
    if (-not $usage) { return $false }
    if ($MaxRequests -gt 0 -and $usage.requests -ge $MaxRequests) { return $true }
    if ($MaxInputTokensK -gt 0 -and ($usage.inputTokens / 1000) -ge $MaxInputTokensK) { return $true }
    return $false
}

function Test-CarrySession {
    if ($script:iterCount -le $script:sessionStartIter) { return $false }
    if ($FreshSessionEvery -le 0) { return $true }
    return (($script:iterCount - $script:sessionStartIter) -lt $FreshSessionEvery)
}

function Test-GreenTree {
    if (-not (Get-Command git -ErrorAction SilentlyContinue)) { return $false }
    $dirty = @(& git -C $Project status --porcelain --untracked-files=normal 2>&1)
    return ($LASTEXITCODE -eq 0 -and $dirty.Count -eq 0)
}

function Invoke-Run([string]$Msg, [bool]$Final) {
    $script:iterCount++
    if ($Final) { $script:finalLaunched = $true }
    $stamp = Get-Date -Format 'HHmmss'
    $logPath = Join-Path $logDir "iter-$($script:iterCount)-$stamp.log"
    $errPath = Join-Path $logDir "iter-$($script:iterCount)-$stamp.err.log"

    $argsList = @('run', '--agent', $Agent, '--auto')
    if ($script:activeModel) { $argsList += @('--model', $script:activeModel) }
    if (Test-CarrySession) {
        if ($script:usedSession) { $argsList += @('--session', $script:usedSession) }
        else { $argsList += '--continue' }
    }
    $argsList += ('"' + $Msg.Replace('"', '""') + '"')

    $tag = if ($Final) { 'FINAL' } else { 'iter' }
    Write-Host ("[{0}] {1}: launching opencode ({2})..." -f $script:iterCount, $tag, $script:activeModel) -ForegroundColor Yellow

    if (Get-Command git -ErrorAction SilentlyContinue) {
        $dirty = @(& git -C $Project status --porcelain --untracked-files=normal 2>&1)
        if ($LASTEXITCODE -eq 0 -and $dirty.Count -gt 0) {
            Write-Host ("  carrying over unfinished work (changes x{0}) - agent must finish & commit it first." -f $dirty.Count) -ForegroundColor Yellow
            ($dirty | Select-Object -First 8) | ForEach-Object { Write-Host ("      " + $_) -ForegroundColor DarkGray }
        }
    }

    $p = Start-Process -FilePath $opencodeExe -ArgumentList $argsList `
        -WorkingDirectory $Project -WindowStyle Hidden `
        -RedirectStandardOutput $logPath -RedirectStandardError $errPath -PassThru

    $procSw = [System.Diagnostics.Stopwatch]::StartNew()
    $windowMs = [int]([TimeSpan]::FromMinutes($IterMinutes).TotalMilliseconds)
    $remainingMs = [int](($deadline - $sw.Elapsed).TotalMilliseconds)
    if ($windowMs -gt $remainingMs) { $windowMs = $remainingMs }
    if ($windowMs -lt 1000) { $windowMs = 1000 }

    $wasKilled = -not $p.WaitForExit($windowMs)
    if ($wasKilled) {
        # Window elapsed but the agent is still mid-work. Do NOT kill immediately:
        # give it a grace period to reach a GREEN (committed, clean-tree) state. If
        # the worktree is still dirty when grace expires, kill WITHOUT stashing -
        # partial work stays in the tree and the next session finishes it.
        $graceS = [int](([TimeSpan]::FromMinutes([Math]::Max(2, $IterMinutes / 2))).TotalSeconds)
        $remainingS = [int](($deadline - $sw.Elapsed).TotalSeconds)
        if ($graceS -gt $remainingS) { $graceS = $remainingS }
        if ($graceS -gt 0) {
            Write-Host ("  window done, letting the agent wrap up (up to {0}s grace)..." -f $graceS) -ForegroundColor Magenta
        }
        $graceEnd = $procSw.Elapsed + [TimeSpan]::FromSeconds($graceS)
        $cleanStreak = 0
        while (-not $p.HasExited -and $procSw.Elapsed -lt $graceEnd) {
            Start-Sleep -Seconds 20
            if (Get-Command git -ErrorAction SilentlyContinue) {
                $dirty = @(& git -C $Project status --porcelain --untracked-files=normal 2>&1)
                if ($LASTEXITCODE -eq 0 -and $dirty.Count -eq 0) {
                    $cleanStreak++
                    if ($cleanStreak -ge 3) {
                        Write-Host '  green tree reached - ending iteration on a commit.' -ForegroundColor Green
                        break
                    }
                } else {
                    $cleanStreak = 0
                }
            }
        }
        if (-not $p.HasExited) { $p.Kill(); $p.WaitForExit() }
        else { $wasKilled = $false }
        Write-Host '  iteration ended - any partial work stays in the tree (not stashed).' -ForegroundColor Magenta
    }
    $procSw.Stop()

    try {
        $sess = & $opencodeExe session list -n 1 --format json 2>$null | ConvertFrom-Json
        if ($sess -is [array]) { $sess = $sess[0] }
        if ($sess.id) {
            $script:usedSession = [string]$sess.id
            $script:sessionStartIter = $script:iterCount
            Write-Host ("  session now: {0}" -f $script:usedSession) -ForegroundColor DarkGray
        }
    } catch {}

    Write-Host ("  elapsed: {0} min / {1}" -f [math]::Round($sw.Elapsed.TotalMinutes, 1), $Minutes)
    if (Test-Path $logPath) {
        (Get-Content $logPath -Tail 12 -ErrorAction SilentlyContinue) | ForEach-Object {
            Write-Host ("    | " + $_) -ForegroundColor DarkGray
        }
    }
    if ((Test-Path $errPath) -and (Get-Item $errPath).Length -gt 0) {
        (Get-Content $errPath -Tail 3 -ErrorAction SilentlyContinue) | ForEach-Object {
            Write-Host ("    E| " + $_) -ForegroundColor DarkRed
        }
    }

    $bytes = 0
    if (Test-Path $logPath) { $bytes += (Get-Item $logPath).Length }
    if (Test-Path $errPath) { $bytes += (Get-Item $errPath).Length }

    $quotaHit = Test-QuotaError -LogPath $logPath -ErrPath $errPath
    $noopHit = (-not $wasKilled -and $procSw.ElapsedMilliseconds -lt 15000 -and $bytes -lt 200)
    $switchedFallback = $false

    if ($quotaHit -or $noopHit) {
        $reason = if ($quotaHit) { 'Quota/rate-limit hit' } else { "Instant exit with no output ($bytes bytes, exit=$($p.ExitCode))" }
        if (Switch-ToFallback $reason) {
            $switchedFallback = $true
            Start-Sleep -Seconds 2
        } elseif ($noopHit) {
            $script:stoppedNoop = $true
            Write-Host ("  !! iteration exited instantly with no output ({0} bytes, exit={1})." -f $bytes, $p.ExitCode) -ForegroundColor Red
            Write-Host "  Provider/model likely unavailable (free-tier quota, 429, or wrong key). Stopping instead of burning the deadline." -ForegroundColor Red
            return [pscustomobject]@{ keepGoing = $false; green = $false; switchedFallback = $false }
        }
    }

    $green = Test-GreenTree
    $greenTag = if ($green) { 'clean (green commit)' } else { 'dirty (WIP carried over)' }
    Write-Host ("  tree: {0}" -f $greenTag) -ForegroundColor $(if ($green) { 'Green' } else { 'Yellow' })
    return [pscustomobject]@{
        keepGoing        = ($sw.Elapsed.TotalSeconds -lt $deadline.TotalSeconds)
        green            = $green
        switchedFallback = $switchedFallback
    }
}

try {
    do {
        $usage = Get-ProxyUsage
        $budgetExhausted = Test-BudgetExhausted $usage
        if ($budgetExhausted) {
            if (Switch-ToFallback "Proxy budget reached (req=$($usage.requests)/$MaxRequests)") {
                $budgetExhausted = $false
                $usage = $null
            } elseif ($script:iterCount -eq 0) {
                Write-Host "  budget already exhausted (requests=$($usage.requests), in=$([math]::Round($usage.inputTokens / 1000, 1))K) - not starting." -ForegroundColor Red
                break
            }
        }
        $remainingSec = ($deadline - $sw.Elapsed).TotalSeconds
        $isFinal = $budgetExhausted -or ($remainingSec -le ([TimeSpan]::FromMinutes($IterMinutes).TotalSeconds))

        if ($isFinal) {
            $finalGuard = " If the session summary is already committed and working tree is clean, do NOT create empty commits - just verify everything is green and stop."
            if ($budgetExhausted) {
                $msg = "FINAL ITERATION - the usage budget is almost spent (requests=$($usage.requests)/$MaxRequests). Finish any unfinished feature/epic in the working tree to a full GREEN state (npm run test && npm run lint && npm run build), ensure zero emojis/any/console.log, make a clean cohesive commit and git push origin main, update AUTO_IMPROVE.md with the session summary, and stop. Do not start a brand new large epic." + $finalGuard
            } else {
                $msg = "FINAL ITERATION - almost out of time. Finish any unfinished feature/epic in the working tree (or implement one complete, self-contained epic phase if the tree is clean) to a full GREEN state (npm run test && npm run lint && npm run build), ensure zero emojis/any/console.log, make a clean cohesive commit and git push origin main, update AUTO_IMPROVE.md with the session summary, and stop." + $finalGuard
            }
        } elseif ($iterCount -eq 0) {
            $msg = "First pass as Senior FitQuest Engineer. 1) Check 'git status --porcelain': if there is unfinished WIP from a prior run, review it and finish/commit it cleanly first. 2) Read AUTO_IMPROVE.md, GAME_DESIGN.md, and load the 'fitquest-standards' skill. 3) We are building a flagship RPG fitness project with Senior-level clean modular code (NO emojis anywhere in src/, NO comments/any/console.log, NO dumping code into 1500-line pages - extract modules into src/game/ and src/components/<feature>/). 4) Do NOT waste time on trivial 1-button tweaks. Pick the highest-priority unchecked Epic (starting with Priority 0 if open, otherwise Priority 1) from AUTO_IMPROVE.md and deliver a COMPLETE vertical slice (domain logic + state/STATE_VERSION migration if needed + modular UI wired into the app + unit tests). 5) Verify npm run test && npm run lint && npm run build and emoji-free check, make a cohesive multi-file commit + git push origin main, and update AUTO_IMPROVE.md."
        } else {
            $msg = "Autonomous Senior Iteration $($iterCount + 1). 1) Check 'git status --porcelain': if unfinished WIP exists, complete and commit it first. 2) Read AUTO_IMPROVE.md and load the 'fitquest-standards' skill. 3) Pick the next highest-priority unchecked Epic or Epic phase from AUTO_IMPROVE.md and build a substantial, complete vertical slice across multiple cohesive files (clean logic in src/game/, state/migration if needed, modular components in src/components/<feature>/, wired UI, thorough vitest tests). Strictly NO emojis in src/, NO any, NO comments, NO trivial micro-tweaks. 4) Pass npm run test && npm run lint && npm run build, commit + git push origin main, update AUTO_IMPROVE.md, and keep building if time remains."
        }

        $result = Invoke-Run -Msg $msg -Final $isFinal
        $keepGoing = $result.keepGoing

        if ($usage) {
            $usageLine = "usage: req=$($usage.requests)/$MaxRequests (hard $DailyReq/day)"
            if ($MaxInputTokensK -gt 0) { $usageLine += " | in=$([math]::Round($usage.inputTokens / 1000, 1))K/${MaxInputTokensK}K" }
            Write-Host ("  " + $usageLine) -ForegroundColor DarkCyan
        }

        if ($budgetExhausted) {
            Write-Host '  -> budget reached.' -ForegroundColor Yellow
            $keepGoing = $false
        }

        if ($isFinal) {
            if ($result.switchedFallback -and $sw.Elapsed.TotalSeconds -lt $deadline.TotalSeconds) {
                Write-Host '  -> switched to fallback during final iteration - retrying with fallback model.' -ForegroundColor Yellow
            } else {
                if ($result.green) {
                    Write-Host '  -> final iteration finished on a green commit - stopping the loop.' -ForegroundColor Green
                } else {
                    Write-Host '  -> final iteration done with leftover WIP (end-of-run checkpoint preserves it) - stopping the loop.' -ForegroundColor Yellow
                }
                $keepGoing = $false
            }
        }
    } while ($keepGoing -and $sw.Elapsed -lt $deadline)
} finally {
    if ($script:proxyProc -and -not $script:proxyProc.HasExited) {
        Stop-Process -Id $script:proxyProc.Id -Force -ErrorAction SilentlyContinue
        $script:proxyProc.WaitForExit()
        Write-Host 'Throttle proxy stopped.' -ForegroundColor Cyan
    }
}

$sw.Stop()
$totMin = [math]::Round($sw.Elapsed.TotalMinutes, 1)
$realIter = $iterCount
Write-Host ""
if ($script:stoppedNoop) {
    Write-Host "STOPPED EARLY: the model produced no output - check the provider (free-tier quota / API key / network / 429). Any partial work is still in the working tree (not stashed)." -ForegroundColor Red
}

# End of run: if a hard stop caught the agent mid-work, checkpoint the leftover
# tracked changes so nothing is lost. Never stash them - they stay on the branch.
if (Get-Command git -ErrorAction SilentlyContinue) {
    $dirty = @(& git -C $Project status --porcelain --untracked-files=normal 2>&1)
    if ($LASTEXITCODE -eq 0 -and $dirty.Count -gt 0) {
        Write-Host ("Checkpointing {0} uncommitted change(s) so nothing is lost..." -f $dirty.Count) -ForegroundColor Yellow
        try {
            & git -C $Project add -A 2>&1 | Out-Null
            & git -C $Project commit -m "improver: checkpoint @ run end (preserved WIP)" 2>&1 | Out-Null
            if ($LASTEXITCODE -eq 0) {
                & git -C $Project push origin HEAD 2>&1 | Out-Null
                Write-Host '  -> checkpoint committed and pushed.' -ForegroundColor Green
            } else {
                Write-Host '  -> nothing to commit (tree clean or commit failed).' -ForegroundColor DarkGray
            }
        } catch {
            Write-Host ("  checkpoint failed: " + $_.Exception.Message) -ForegroundColor Red
        }
    }
}

Write-Host "DONE: $totMin min, $realIter iterations. Summary in AUTO_IMPROVE.md and git log." -ForegroundColor Green
