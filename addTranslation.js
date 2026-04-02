const fs = require('node:fs')
const path = require('node:path')

const translations = {
  en: {
    feat_ai_song_maker: 'AI song maker',
  },
  'zh-CN': {
    feat_ai_song_maker: 'AI 歌曲制作器',
  },
  'zh-HK': {
    feat_ai_song_maker: 'AI 歌曲製作器',
  },
  'zh-TW': {
    feat_ai_song_maker: 'AI 歌曲製作器',
  },
  es: {
    feat_ai_song_maker: 'Creador de canciones con IA',
  },
  fr: {
    feat_ai_song_maker: 'Créateur de chansons IA',
  },
  de: {
    feat_ai_song_maker: 'KI-Song-Ersteller',
  },
  ja: {
    feat_ai_song_maker: 'AIソングメーカー',
  },
  ko: {
    feat_ai_song_maker: 'AI 노래 제작기',
  },
  ru: {
    feat_ai_song_maker: 'Создатель песен с ИИ',
  },
  pt: {
    feat_ai_song_maker: 'Criador de músicas com IA',
  },
  th: {
    feat_ai_song_maker: 'เครื่องมือสร้างเพลง AI',
  },
  vi: {
    feat_ai_song_maker: 'Trình tạo bài hát AI',
  },
}
const LOCALES_DIR = path.join(__dirname, './packages/i18n/translations')

function addTranslation() {
  fs.readdirSync(LOCALES_DIR).forEach((file) => {
    if (file.endsWith('.json')) {
      const lang = file.replace('.json', '')
      const filePath = path.join(LOCALES_DIR, file)

      try {
        const content = fs.readFileSync(filePath, 'utf8')
        const existingTranslations = JSON.parse(content)
        const newTranslations = translations[lang] || {}

        // 深度合并对象，新值会覆盖旧值
        const updatedTranslations = deepMerge(
          existingTranslations,
          newTranslations
        )

        fs.writeFileSync(
          filePath,
          `${JSON.stringify(updatedTranslations, null, 2)}\n`,
          'utf8'
        )

        console.log(`✅ Successfully updated ${file}`)
      } catch (error) {
        console.error(`❌ Error processing ${file}:`, error)
      }
    }
  })
}

// 深度合并对象的辅助函数
function deepMerge(target, source) {
  const output = { ...target }

  Object.keys(source).forEach((key) => {
    if (isObject(source[key]) && isObject(target[key])) {
      output[key] = deepMerge(target[key], source[key])
    } else {
      output[key] = source[key]
    }
  })

  return output
}

// 检查是否为对象的辅助函数
function isObject(item) {
  return item && typeof item === 'object' && !Array.isArray(item)
}

addTranslation()
