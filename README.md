# 家庭助理（family-assistant）

网页端为主、微信小程序可复用的家庭生活管理平台。基于 uni-app（Vue 3）+ Vite，一套代码编译 H5 网页与微信小程序。

## 功能模块

首页采用「今日天气 + 今日日程」同排布局，下方为「本月收支」与 3×3 九宫格常用功能：

| 模块 | 主要功能 |
| --- | --- |
| 快乐家园 | 家庭照片墙、收藏资料、生活趣闻、百宝箱、家庭会议中心，支持附件上传 |
| 家庭财务 | 按成员录入收支、分类统计与家庭合计汇总 |
| 家庭健康 | 指标记录、体检报告上传、饮食作息与运动饮水、健康计划 |
| 旅游出行 | 出行计划、旅游攻略（链接或文件）、旅游记录 |
| 家庭日程 | 按成员添加日程，当天事项自动在首页提醒 |
| 家庭知识库 | 导入「太阳系知识库体系」14 分类 / 18 本书，书架式阅读与资料上传 |
| 全球资讯 | BBC / CNBC / ScienceDaily RSS 实时聚合，按经济、金融、健康生活、新奇事件分类，点击跳转原文 |
| 家庭成员 | 成员档案与权限 |
| 天气出行 | Open-Meteo 免费天气接口，7 天预报与出行建议 |

## 本地运行

```bash
npm install
npm run dev:h5           # 网页端开发服务，默认 http://127.0.0.1:5173/
npm run dev:mp-weixin    # 微信小程序开发
npm run build:h5         # 构建网页端，产物 dist/build/h5
npm run build:mp-weixin  # 构建小程序，产物 dist/build/mp-weixin
```

## 数据与合规说明

- 默认使用浏览器/小程序本地存储；在 `src/config/index.js` 填写 `CLOUD_ENV` 后切换至微信云开发，需创建 `family_members`、`schedules`、`finance_records`、`health_records`、`knowledge`、`settings` 等集合。
- 小程序正式版需在公众平台配置 request 合法域名：`geocoding-api.open-meteo.com`、`api.open-meteo.com`、`api.rss2json.com`。
- 健康内容仅作指标科普与记录，不提供诊断；财务内容仅做记录统计，不提供投资建议；资讯为聚合跳转并标注来源。

> 注意：GitHub 仓库使用 SHA-256 对象格式，Gitee 仓库使用 SHA-1 对象格式，两者不能直接用同一个本地 `.git` 互推。本机在 `D:\家庭助理\.git-github-sha256` 维护了共享工作区的 SHA-256 仓库用于 GitHub 推送。
