import { Heart } from './Heart'

export function EmptyTab({ title, note }: { title: string; note: string }) {
  return (
    <section className="animate-fade-in rounded-3xl bg-card p-8 text-center shadow-soft">
      <Heart className="mx-auto mb-3 text-pink opacity-60" size={20} />
      <h2 className="text-2xl font-medium">{title}</h2>
      <p className="mt-2 text-ink-soft">{note}</p>
    </section>
  )
}
