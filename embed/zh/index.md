# 徽章与小组件 · Loop

最新官方What artists taught us about creative tools in 202612/17 22:00官方PerfectTed is making AI everyone’s advantage12/17 17:31官方Serverless Training deprecation: GLM 5.312/17 06:34新模型发现新模型 gpt-6.3-astra-law（OpenAI）12/16 09:52调价Solar Mini 4.5 调价12/16 08:00故障DeepSeek：DeepSeek API 部分中断（DeepSeek API Partially Unavailable）12/15 19:10新模型待确认发现新模型 MiniMax-M4-Highspeed（MiniMax）12/15 01:34
官方What artists taught us about creative tools in 202612/17 22:00官方PerfectTed is making AI everyone’s advantage12/17 17:31官方Serverless Training deprecation: GLM 5.312/17 06:34新模型发现新模型 gpt-6.3-astra-law（OpenAI）12/16 09:52调价Solar Mini 4.5 调价12/16 08:00故障DeepSeek：DeepSeek API 部分中断（DeepSeek API Partially Unavailable）12/15 19:10新模型待确认发现新模型 MiniMax-M4-Highspeed（MiniMax）12/15 01:34

# 徽章与小组件

把实时价格或服务状态放进 README、文档或网页。免费，不用密钥。请保留来源链接。

API 价格状态可用率会员套餐

徽章
[](https://loop.firmiana.si/)
卡片

Markdown复制已复制

HTML复制已复制

iframe复制已复制

Script复制已复制

## 地址规则

类型 | 地址 |

价格徽章 | https://loop.firmiana.si/badges/v1/price/{厂商}/{模型}.svg |

状态徽章 | https://loop.firmiana.si/badges/v1/status/{厂商}.svg |

可用率徽章 | https://loop.firmiana.si/badges/v1/uptime/{厂商}.svg |

套餐徽章 | https://loop.firmiana.si/badges/v1/plan/{厂商}/{产品}/{套餐}.svg |

shields.io endpoint | https://loop.firmiana.si/badges/v1/…/{id}.json |

卡片（iframe） | https://loop.firmiana.si/embed/v1/card.html?price={厂商}/{模型} |

卡片数据 | https://loop.firmiana.si/embed/v1/cards.json |

脚本 | https://loop.firmiana.si/embed/v1/embed.js |

## 说明

- 徽章是静态 SVG，随网站一起重建：价格每天，状态每 30 分钟。

- 每个徽章都有同名 .json，符合 shields.io endpoint 格式，想用 shields.io 的样式可以直接接。

- 卡片跟随读者的浅色或深色设置。加 data-theme="light" 或 "dark" 可固定，data-lang="zh" 显示中文。

- 数据采用 CC BY 4.0。卡片自带来源链接；用徽章时请链接回本站。
