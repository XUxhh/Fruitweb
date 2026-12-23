# 背景音乐（audio/）

把各地区的背景音乐放进本文件夹，文件名**必须**与下表第一列一致。`data/audio.js` 会根据当前页面所在地区自动加载对应文件（缺省会加载 `main.mp3`）。

| 文件名 | 地区 | 用在哪些页面 |
|---|---|---|
| `main.mp3` | 通用（主页 / 全图鉴） | `index.html`、`atlas.html` |
| `asia-se.mp3` | 东南亚 | `atlas.html?key=asia-se`、该地区水果详情页 |
| `asia-east.mp3` | 东亚 | `atlas.html?key=asia-east`、该地区水果详情页 |
| `africa.mp3` | 非洲 | `atlas.html?key=africa`、该地区水果详情页 |
| `south-america.mp3` | 南美洲 | `atlas.html?key=south-america`、该地区水果详情页 |
| `central-america.mp3` | 中美洲 | `atlas.html?key=central-america`、该地区水果详情页 |
| `oceania.mp3` | 大洋洲 | `atlas.html?key=oceania`、该地区水果详情页 |
| `north-america.mp3` | 北美洲 | `atlas.html?key=north-america`、该地区水果详情页 |

## 推荐音色（符合当地风俗）

- **东南亚**：甘美兰（gamelan）金属打击乐、竹笛
- **东亚**：古筝 / 二胡 / 笛子，五声音阶
- **非洲**：非洲鼓（djembe）、拨弦琴（kora）
- **南美洲**：安第斯排箫（pan flute）、恰朗戈琴
- **中美洲**：木琴（marimba）、拉丁吉他的轻快节奏
- **大洋洲**：迪吉里杜管（didgeridoo）、原住民节奏
- **北美洲**：原住民长笛（Native American flute）

## 要求

- 格式：**MP3**（浏览器兼容最好）
- 建议 128kbps、单曲 60–120 秒、**可无缝循环**
- **务必确认授权**：CC0 / 公有领域 / 已获授权，避免版权问题
- 如果某个文件缺失，页面会自动回退到内置的合成氛围音，不会报错

## 已内置曲目来源（署名）

| 文件 | 曲目 | 来源 |
|---|---|---|
| `main.mp3` | Happy Alley | Kevin MacLeod，CC BY 4.0 |
| `asia-se.mp3` | Cambodian Odyssey | Kevin MacLeod，CC BY 4.0 |
| `asia-east.mp3` | Eastern Thought | Kevin MacLeod，CC BY 4.0 |
| `africa.mp3` | Bumba Crossing | Kevin MacLeod，CC BY 4.0 |
| `south-america.mp3` | Samba Isobel | Kevin MacLeod，CC BY 4.0 |
| `central-america.mp3` | Carnivale Intrigue | Kevin MacLeod，CC BY 4.0 |
| `oceania.mp3` | Chee Zee Jungle | Kevin MacLeod，CC BY 4.0 |
| `north-america.mp3` | Nu Flute | Kevin MacLeod，CC BY 4.0 |

Kevin MacLeod 曲目均来自 [incompetech.com](https://incompetech.com)，授权 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)（需署名）。
