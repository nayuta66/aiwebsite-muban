import { HeroSection } from '../components/HeroSection'
import { PainPointsSection } from '../components/PainPointsSection'
import { PricingSection } from '../components/PricingSection'
import { CasesSection } from '../components/CasesSection'
import { ProcessSection } from '../components/ProcessSection'
import { FaqSection } from '../components/FaqSection'
import { ContactSection } from '../components/ContactSection'

export function PortalDevelopmentPage() {
  return (
    <div className="min-h-screen">
      <HeroSection />
      <PainPointsSection />
      <PricingSection />
      <CasesSection />
      <ProcessSection />
      <FaqSection />
      <ContactSection />
    </div>
  )
}