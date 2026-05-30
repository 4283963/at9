## 1. 架构设计

```mermaid
flowchart LR
    subgraph "前端 (Vue 3 + Vite)"
        A["上传页面 /disk/upload"] --> B["MD5计算模块 (spark-md5)"]
        A --> C["文件分片模块"]
        A --> D["上传管理 (并发控制)"]
    end
    subgraph "后端 (Node.js + Express)"
        E["API 控制器"] --> F["秒传接口 /sec-upload"]
        E --> G["分片上传接口 /upload-chunk"]
        E --> H["合并接口 /merge"]
        F --> I["文件元数据存储 (SQLite)"]
        G --> J["分片文件存储 (文件系统)"]
        H --> K["文件合并服务"]
        K --> I
        K --> J
    end
    D -->|HTTP| E
```

## 2. 技术描述
- 前端：Vue 3 + TypeScript + Vite + TailwindCSS 3 + Vue Router 4 + spark-md5
- 后端：Node.js + Express 4 + TypeScript + better-sqlite3 + multer
- 初始化工具：vite-init (vue-express-ts 模板)
- 数据库：SQLite（文件元数据存储）
- 文件存储：本地文件系统

## 3. 路由定义

### 前端路由
| 路由 | 页面 | 描述 |
|------|------|------|
| /disk/upload | UploadPage | 大文件上传页面 |

### 后端 API 路由
| 方法 | 路由 | 描述 |
|------|------|------|
| POST | /api/file/sec-upload | 秒传检查接口 |
| POST | /api/file/upload-chunk | 分片上传接口 |
| POST | /api/file/merge | 文件合并接口 |

## 4. API 定义

### 类型定义
```typescript
interface FileChunk {
  fileMd5: string;
  chunkIndex: number;
  totalChunks: number;
  chunkSize: number;
  fileName: string;
  fileSize: number;
}

interface SecUploadRequest {
  fileMd5: string;
  fileName: string;
  fileSize: number;
}

interface SecUploadResponse {
  success: boolean;
  exist: boolean;
  message: string;
  fileId?: string;
}

interface ChunkUploadResponse {
  success: boolean;
  message: string;
  received: boolean;
}

interface MergeRequest {
  fileMd5: string;
  fileName: string;
  fileSize: number;
  totalChunks: number;
  chunkSize: number;
}

interface MergeResponse {
  success: boolean;
  message: string;
  fileId?: string;
  filePath?: string;
}
```

## 5. 服务器架构图

```mermaid
flowchart TD
    A["Express Router"] --> B["FileController"]
    B --> C["FileService"]
    C --> D["FileRepository (SQLite)"]
    C --> E["StorageService (文件系统)"]
    D --> F["files 表"]
    E --> G["chunks 目录"]
    E --> H["uploads 目录"]
```

## 6. 数据模型

### 6.1 数据模型定义

```mermaid
erDiagram
    files {
        string id "PK"
        string md5 "UK, 文件MD5"
        string name "文件名"
        integer size "文件大小"
        string path "存储路径"
        datetime created_at "创建时间"
    }
```

### 6.2 DDL 语句
```sql
CREATE TABLE IF NOT EXISTS files (
    id TEXT PRIMARY KEY,
    md5 TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    size INTEGER NOT NULL,
    path TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_files_md5 ON files(md5);
```
