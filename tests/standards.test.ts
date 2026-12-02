import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'

describe('Стандарти коду FitQuest (Автоперевірка)', () => {
  const walkDir = (dir: string, fileList: string[] = []): string[] => {
    if (!fs.existsSync(dir)) return fileList
    const files = fs.readdirSync(dir)
    for (const file of files) {
      const filePath = path.join(dir, file)
      const stat = fs.statSync(filePath)
      if (stat.isDirectory()) {
        if (file !== 'node_modules' && file !== '.git' && file !== 'dist') {
          walkDir(filePath, fileList)
        }
      } else if (/\.(ts|tsx)$/.test(file)) {
        fileList.push(filePath)
      }
    }
    return fileList
  }

  it('не містить заборонених console.log у продакшн коді src/', () => {
    const srcFiles = walkDir('src')
    const violations: string[] = []

    for (const file of srcFiles) {
      const content = fs.readFileSync(file, 'utf8')
      const lines = content.split('\n')
      lines.forEach((line, idx) => {
        if (/console\.log\(/.test(line) && !/\/\/\s*eslint-disable/.test(line)) {
          violations.push(`${file}:${idx + 1} -> ${line.trim()}`)
        }
      })
    }

    expect(violations).toEqual([])
  })

  it('не містить заборонених завчасно залишених any у продакшн коді src/', () => {
    const srcFiles = walkDir('src')
    const violations: string[] = []

    for (const file of srcFiles) {
      const content = fs.readFileSync(file, 'utf8')
      const lines = content.split('\n')
      lines.forEach((line, idx) => {
        if (/:\s*any\b/.test(line) || /as\s+any\b/.test(line)) {
          violations.push(`${file}:${idx + 1} -> ${line.trim()}`)
        }
      })
    }

    expect(violations).toEqual([])
  })

  it('не містить емодзі та юнікод-піктограм у продакшн коді src/', () => {
    const srcFiles = walkDir('src')
    const violations: string[] = []

    for (const file of srcFiles) {
      const content = fs.readFileSync(file, 'utf8')
      const lines = content.split('\n')
      lines.forEach((line, idx) => {
        const matches = line.match(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/gu)
        if (matches) {
          violations.push(`${file}:${idx + 1} -> ${matches.join(' ')}`)
        }
      })
    }

    expect(violations).toEqual([])
  })
})
