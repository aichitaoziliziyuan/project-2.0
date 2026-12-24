# 宝宝成长记 2.0

一个面向家人的宝宝日常记录应用：只保留**喂养、尿布、睡眠**三类记录，单页完成查看、添加、切换日期与身体数据维护。小屏用 Tab 切换三类记录，大屏（≥ 900px）三列并排展示；所有添加默认值优先，尽量 2 步完成。

## 功能特性

- **主页面**
  - 顶部：宝宝昵称与月龄、日期（点击打开日历）、三个添加按钮（喂养 / 尿布 / 睡眠）。
  - 小屏（< 900px）：Tab 切换「喂养 / 尿布 / 睡眠」，Tab 显示当日条数；进行中睡眠横幅置顶，任意 Tab 可一键「醒了」。
  - 大屏（≥ 900px）：记录区分三列并排，每列独立展示并显示当日汇总；底部身体数据通栏。
  - 底部固定展示最近一天的身体数据：体重（kg）/ 身高（cm）/ 头围（cm），点击可更新。
- **喂养**：时间、母乳 / 配方奶 / 水、量（单位 ml，**必填**）；快捷值 30/60/90/120/150 ml，默认记住上次类型与用量。
- **尿布**：时间、小便 / 大便 / 都有、颜色（仅大便 / 都有时：黄/绿/棕/黑/红/白）、量（少 / 中 / 多）。
- **睡眠**：入睡时间、醒来时间（默认「还没醒」，保存后开始计时，醒来点「醒了」结束；也可直接补录醒来时间）、方向（左 / 右 / 平）。
- **日历**：月历弹层，有记录的日期显示圆点，可切换月份、回到今天、查看历史日期。
- **家庭与宝宝**：注册登录、创建家庭、8 位邀请码加入家庭、多宝宝添加与切换、退出登录。
- **记录管理**：点击记录可编辑，删除有二次确认；15 秒自动刷新 + 页面聚焦刷新，家人多端共享同一份数据。
- **身体数据**：按「宝宝 + 测量日期」唯一存储，**每天只保留一条**，同一天重复保存会覆盖当天数据。

## 技术栈

| 层 | 选型 |
| --- | --- |
| 框架 | Next.js 15（App Router）+ React 19 + TypeScript |
| UI | Tailwind CSS 3 + shadcn/ui 风格组件（Radix UI、class-variance-authority、lucide-react、sonner） |
| 数据 | Prisma 6 + SQLite（本地）/ Turso（云端，`@prisma/adapter-libsql`） |
| 认证 | jose（JWT 会话 Cookie）+ bcryptjs |
| 校验 | zod |
| 运行环境 | Node.js 20+（推荐 22） |

## 快速开始

```bash
cd project-2.0
npm install

# 1. 准备环境变量（若 .env 不存在）
cp .env.example .env
# 编辑 .env：设置 DATABASE_URL 与 SESSION_SECRET

# 2. 生成随机 SESSION_SECRET 并追加到 .env（若尚未设置）
node -e "console.log('SESSION_SECRET=\"' + require('crypto').randomBytes(32).toString('hex') + '\"')" >> .env

# 3. 初始化数据库
npx prisma generate
npx prisma db push

# 4. 启动开发服务
npm run dev
```

访问 <http://localhost:3200>，首次使用先注册账号，然后创建家庭并添加宝宝（或输入家人的邀请码加入）。

> 当前项目默认使用本地 SQLite：`data/baby.db`（由 `.env` 的 `DATABASE_URL="file:../data/baby.db"` 指定）。

## 环境变量

| 变量 | 必填 | 说明 |
| --- | --- | --- |
| `DATABASE_URL` | 是 | 本地 SQLite 路径，默认 `file:../data/baby.db` |
| `SESSION_SECRET` | 是 | 登录会话 JWT 签名密钥，至少 16 位，建议 32 字节随机十六进制字符串；修改后所有用户需重新登录 |
| `TURSO_DATABASE_URL` | 否 | 配置后运行时自动切换为 Turso libSQL 适配器 |
| `TURSO_AUTH_TOKEN` | 否 | Turso 访问令牌 |
| `COOKIE_SECURE` | 否 | 设为 `true` 时 Cookie 仅通过 HTTPS 发送，线上 HTTPS 环境建议开启 |

`SESSION_SECRET` 仅用于签发和校验登录 Cookie，不是数据库密码；不要提交到 Git（`.env`、`data/*.db` 已在 `.gitignore` 中忽略）。

## 常用脚本

| 命令 | 说明 |
| --- | --- |
| `npm run dev` | 启动开发服务（0.0.0.0:3200） |
| `npm run build` | 生产构建 |
| `npm start` | 启动生产服务（需设置 `SESSION_SECRET`） |
| `npx prisma db push` | 将 `prisma/schema.prisma` 同步到数据库 |
| `npx prisma generate` | 重新生成 Prisma Client |

生产启动示例：

```bash
npm run build
SESSION_SECRET="<你的随机密钥>" npm start
```

## 目录结构

```
project-2.0/
├─ prisma/
│  └─ schema.prisma          # 数据模型
├─ data/                     # 本地 SQLite 数据文件（gitignored）
├─ src/
│  ├─ app/
│  │  ├─ layout.tsx          # 根布局 + Toaster
│  │  ├─ globals.css         # Tailwind 与主题变量
│  │  ├─ page.tsx            # 主页面（服务端取数）
│  │  ├─ login/ register/    # 登录 / 注册
│  │  ├─ setup/              # 创建 / 加入家庭
│  │  └─ actions/            # Server Actions：auth / family / records / body
│  ├─ components/
│  │  ├─ ui/                 # shadcn 风格基础组件（Button / Dialog / AlertDialog / Tabs / Input / Label）
│  │  ├─ home-client.tsx     # 主页面交互（响应式布局、Tab、弹层调度）
│  │  ├─ feeding-dialog.tsx  # 喂养弹层
│  │  ├─ diaper-dialog.tsx   # 尿布弹层
│  │  ├─ sleep-dialog.tsx    # 睡眠弹层
│  │  ├─ body-dialog.tsx     # 身体数据弹层
│  │  ├─ calendar-dialog.tsx # 日历弹层
│  │  ├─ family-dialog.tsx   # 宝宝与家庭弹层
│  │  ├─ ongoing-card.tsx    # 进行中睡眠计时卡片
│  │  ├─ time-field.tsx      # 时间选择字段
│  │  ├─ auth-form.tsx       # 登录 / 注册表单
│  │  ├─ setup-client.tsx    # 初始化引导表单
│  │  └─ auto-refresh.tsx    # 自动刷新
│  └─ lib/
│     ├─ db.ts               # Prisma Client（支持 SQLite / Turso）
│     ├─ session.ts          # JWT 会话 Cookie
│     ├─ auth.ts             # 当前用户 / 家庭上下文
│     ├─ access.ts           # 家庭与宝宝归属校验
│     ├─ queries.ts          # 主页面数据查询
│     ├─ dates.ts            # 时区（Asia/Shanghai）与日期工具
│     ├─ constants.ts        # 枚举与文案
│     ├─ validators.ts       # zod 校验
│     └─ utils.ts            # cn()
├─ .env.example
├─ next.config.ts
├─ tailwind.config.ts
└─ package.json
```

## 数据模型

- `User`：账号（邮箱、bcrypt 密码哈希、昵称）。
- `Family` / `FamilyMember`：家庭与成员关系，家庭有唯一 8 位 `inviteCode`。
- `Baby`：宝宝档案（昵称、出生日期、性别），归属家庭。
- `FeedingRecord`：`fedAt`、`type`（`BREAST | FORMULA | WATER`）、`amountMl`（必填）。
- `DiaperRecord`：`happenedAt`、`kind`（`PEE | POO | MIXED`）、`color`（仅 `POO / MIXED`）、`amount`（`LITTLE | MEDIUM | MUCH`）。
- `SleepRecord`：`startAt`、`endAt`（`null` 表示进行中）、`direction`（`LEFT | RIGHT | BACK`）。
- `BodyRecord`：`measuredDate`（`YYYY-MM-DD`）、`weightKg`、`heightCm`、`headCm`；`@@unique([babyId, measuredDate])` 保证每天只保留一条。

## 关键规则

- 时间默认「现在」；在历史日期下新增记录，默认日期为所查看的历史日期。
- 喂养量为必填，为空时保存按钮不可用；默认记住上次类型与用量。
- 同一宝宝同时只允许一条进行中的睡眠；跨天睡眠按入睡时间所在日期归属。
- 日历圆点表示当天存在任意一类记录；切换日期后小屏 Tab 与大屏三列同步刷新。
- 所有写操作都会校验当前用户是否属于该宝宝所在家庭。

## 重置本地数据

```bash
# 停止服务后删除本地库文件，再重新建表
rm -f data/baby.db
npx prisma db push
```
