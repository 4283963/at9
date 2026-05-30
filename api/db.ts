import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const DATA_DIR = path.join(__dirname, '..', 'data')
const DB_FILE = path.join(DATA_DIR, 'files.json')

export interface FileRecord {
  id: string
  md5: string
  name: string
  size: number
  path: string
  createdAt: string
}

class FileDatabase {
  private records: Map<string, FileRecord> = new Map()

  constructor() {
    this.ensureDataDir()
    this.loadFromDisk()
  }

  private ensureDataDir(): void {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true })
    }
  }

  private loadFromDisk(): void {
    try {
      if (fs.existsSync(DB_FILE)) {
        const data = JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'))
        if (Array.isArray(data)) {
          data.forEach((record) => {
            this.records.set(record.md5, record)
          })
        }
      }
    } catch (error) {
      console.error('Failed to load database:', error)
    }
  }

  private saveToDisk(): void {
    try {
      const data = Array.from(this.records.values())
      fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8')
    } catch (error) {
      console.error('Failed to save database:', error)
    }
  }

  findByMd5(md5: string): FileRecord | undefined {
    return this.records.get(md5)
  }

  create(record: Omit<FileRecord, 'createdAt'>): FileRecord {
    const newRecord: FileRecord = {
      ...record,
      createdAt: new Date().toISOString(),
    }
    this.records.set(newRecord.md5, newRecord)
    this.saveToDisk()
    return newRecord
  }

  list(): FileRecord[] {
    return Array.from(this.records.values())
  }
}

export const db = new FileDatabase()
