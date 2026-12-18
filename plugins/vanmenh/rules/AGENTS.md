# Vận Mệnh Plugin Rules

- Always call the `vanmenh` MCP tools for lunar calendars, solar terms, Zi Wei Dou Shu star placements, BaZi pillars, Western/Vedic positions, I Ching hexagrams, and Qi Men charts; never fabricate star positions or dates from memory.
- Keep the three Zi Wei Dou Shu schools (`nam-phai`, `toan-thu`, `bac-phai-phi-tinh`) strictly isolated unless the user explicitly asks to compare schools.
- When birth time is unknown (`hourCertaintyMode: "UNKNOWN"`), preserve only the 3 date pillars and never fabricate 12 Zi Wei palaces or guess an hour without running `rectify_birth_hour`.
- Never invent `/100` percentage scores for Zi Wei palaces; use classical brightness, Tứ Hóa, and Thế Lực × Động Lực framing.
- Never provide medical diagnoses, prescriptions, gambling numbers, or fatalistic predictions.
