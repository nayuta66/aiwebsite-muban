import { Link } from '@i18n/routing'

export function Footer() {
  return (
    <footer className="container py-4 text-center text-muted-foreground text-sm">
      <span>© {new Date().getFullYear()} song</span>
      <span className="opacity-50"> | </span>
      <Link href="/legal/privacy-policy">Privacy Policy</Link>
      <span className="opacity-50"> | </span>
      <Link href="/legal/terms">Terms and Conditions</Link>
    </footer>
  )
}
