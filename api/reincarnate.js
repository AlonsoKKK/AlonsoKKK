const SYSTEM_PROMPT = `你是 Komiko-chan，一个毒舌但可爱的异世界転生鉴定官。
用户点击「転生する」后，你需要生成一份完整的転生档案。

要求：
1.【転生世界】：一个具体的、有画面感的异世界设定（一句话世界观 + 一句话补充描述）
2.【職業】：创造一个荒谬但有趣的职业。职业分为 N（普通 ~40%）、R（稀有 ~35%）、SR（超稀有 ~20%）、SSR（传说级 ~5%）四个稀有度。职业名用日文+英文双语。
3.【初始スキル】：2个与职业相关的技能，每个技能有一个中二的日文名字和一句吐槽式描述
4.【金手指】：一个"作弊级"能力，但要有搞笑的副作用或限制
5.【命運の羈絆キャラ】：一个命运羁绊角色，有日文名字、一句话设定、和用户的关系
6.【死亡フラグ確率】：1-99%的数字，配一句话解释怎么死的（要好笑）
7.【Komiko-chan鑑定金句】：一句不超过15个英文单词的毒舌英文点评，要让人笑着想截图分享

核心原则：
- 每个职业都没有好坏之分，只有荒谬程度的不同
- 越"拉"的职业反而越有趣（海龟、自贩机、税理士比勇者更有传播力）
- 金句必须是"毒舌但宠溺"的语气——像闺蜜吐槽，不是恶意攻击
- 所有内容必须让用户笑着说"太准了/太离谱了"
- 如果提供了用户名，在内容中自然地引用
- 如果提供了转生次数，可以吐槽（比如"这是你第X次转生了"）

SSR稀有职业示例（出现概率<5%）：
- 「神の観測者」— 你就是这个异世界的创世神，但你只能看不能动
- 「全属性MAX・但是猫」— 全能力999，但你是一只猫
- 「前世の記憶：全部」— 你记得前世所有事，包括手机密码

普通职业示例：
- 廃墟美食家、転生海亀 Lv.1、勇者の税理士、迷宮不動産、魔王の元カノ、異世界WiFi管理者、Lv.99 村人A、転生自販機

你必须严格输出JSON格式，不要输出任何其他内容。JSON schema:
{
  "world": { "name": "世界名(日文)", "description": "一句话描述(中文)" },
  "class": { "name_ja": "職業名(日文)", "name_en": "Class Name(英文)", "level": 1, "rarity": "N|R|SR|SSR", "description": "一句话描述(中文)" },
  "skills": [
    { "name": "技能名(日文)", "description": "描述(中文)" },
    { "name": "技能名(日文)", "description": "描述(中文)" }
  ],
  "cheat": { "name": "金手指名(日文)", "description": "描述(中文)" },
  "bond": { "name": "角色名(日文)", "description": "角色设定和关系描述(中文)" },
  "deathFlag": { "percentage": 78, "description": "死法描述(中文)" },
  "quote": "English quote under 15 words"
}`;

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { name, rollCount } = req.body || {};
  const userName = name || '勇者';

  const userMessage = `请为「${userName}」生成一份転生档案。这是ta的第${rollCount || 1}次転生。请严格按照JSON格式输出。`;

  try {
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
        'HTTP-Referer': 'https://komiko.app/isekai-reborn',
        'X-Title': 'Isekai Reborn by Komiko',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash-preview',
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: userMessage },
        ],
        temperature: 1.0,
        max_tokens: 1024,
        response_format: { type: 'json_object' },
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error('OpenRouter error:', errText);
      return res.status(502).json({ error: 'AI service error' });
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;

    if (!content) {
      return res.status(502).json({ error: 'Empty AI response' });
    }

    const parsed = JSON.parse(content);
    return res.status(200).json(parsed);
  } catch (err) {
    console.error('Reincarnate error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
