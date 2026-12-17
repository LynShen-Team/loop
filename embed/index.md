# Badges and widgets · Loop

LatestOfficialWhat artists taught us about creative tools in 202617 Dec 14:00 UTCOfficialPerfectTed is making AI everyone’s advantage17 Dec 09:31 UTCOfficialServerless Training deprecation: GLM 5.316 Dec 22:34 UTCNew modelgpt-6.3-astra-law (OpenAI) spotted16 Dec 01:52 UTCPriceSolar Mini 4.5: price changed16 Dec 00:00 UTCIncidentDeepSeek: DeepSeek API 部分中断（DeepSeek API Partially Unavailable）15 Dec 11:10 UTCNew modelunconfirmedMiniMax-M4-Highspeed (MiniMax) spotted14 Dec 17:34 UTC
OfficialWhat artists taught us about creative tools in 202617 Dec 14:00 UTCOfficialPerfectTed is making AI everyone’s advantage17 Dec 09:31 UTCOfficialServerless Training deprecation: GLM 5.316 Dec 22:34 UTCNew modelgpt-6.3-astra-law (OpenAI) spotted16 Dec 01:52 UTCPriceSolar Mini 4.5: price changed16 Dec 00:00 UTCIncidentDeepSeek: DeepSeek API 部分中断（DeepSeek API Partially Unavailable）15 Dec 11:10 UTCNew modelunconfirmedMiniMax-M4-Highspeed (MiniMax) spotted14 Dec 17:34 UTC

# Badges and widgets

Put a live price or status into a README, a doc or a web page. Free, no key. Keep the link back to the source.

API priceStatusUptimePlan

Badge
[](https://loop.firmiana.si/)
Card

MarkdownCopyCopied

HTMLCopyCopied

iframeCopyCopied

ScriptCopyCopied

## URL patterns

What | URL |

Price badge | https://loop.firmiana.si/badges/v1/price/{provider}/{model}.svg |

Status badge | https://loop.firmiana.si/badges/v1/status/{provider}.svg |

Uptime badge | https://loop.firmiana.si/badges/v1/uptime/{provider}.svg |

Plan badge | https://loop.firmiana.si/badges/v1/plan/{vendor}/{product}/{plan}.svg |

shields.io endpoint | https://loop.firmiana.si/badges/v1/…/{id}.json |

Card (iframe) | https://loop.firmiana.si/embed/v1/card.html?price={provider}/{model} |

Card data | https://loop.firmiana.si/embed/v1/cards.json |

Script | https://loop.firmiana.si/embed/v1/embed.js |

## Notes

- Badges are static SVG files, rebuilt with the site: prices daily, status every 30 minutes.

- Every badge also has a .json twin in the shields.io endpoint format, if you prefer shields.io styles.

- Cards follow the reader’s light or dark setting. Add data-theme="light" or "dark" to fix one, data-lang="zh" for Chinese.

- Data is CC BY 4.0. The card already carries the source link; with a badge, link it to this site.
