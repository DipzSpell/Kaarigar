import { categories } from './data.js'
import { categoryLabel, strings } from './strings.js'

// A WhatsApp-ready list of the most-vouched kaarigar. With a categoryId it
// lists that trade (top 5); without, it lists the top kaarigar per trade.
export function shareText({ workers, society, categoryId, lang }) {
  const t = strings[lang]
  const inSociety = workers
    .filter((w) => w.societyId === society.id)
    .sort((a, b) => b.vouchCount - a.vouchCount)

  const line = (w) =>
    `• ${w.name} — ${w.phone} (${w.vouchCount} 👍)`

  let body
  if (categoryId) {
    const category = categories.find((c) => c.id === categoryId)
    body = [
      `${category.icon} ${categoryLabel(category, lang)}`,
      ...inSociety.filter((w) => w.categoryId === categoryId).slice(0, 5).map(line),
    ].join('\n')
  } else {
    body = categories
      .map((category) => {
        const top = inSociety.find((w) => w.categoryId === category.id)
        return top ? `${category.icon} ${categoryLabel(category, lang)}: ${line(top).slice(2)}` : null
      })
      .filter(Boolean)
      .join('\n')
  }

  return `*${t.shareHeader} — ${society.name}*\n\n${body}\n\n${t.shareFooter}`
}

export function whatsappShareUrl(text) {
  return 'https://wa.me/?text=' + encodeURIComponent(text)
}
