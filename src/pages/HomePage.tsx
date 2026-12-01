import { useAuth } from '../contexts/useAuth';
import { getPreferredDisplayName } from '../lib/userDisplay';
import { CinematicHero } from '../components/home/CinematicHero';
import { StartSection } from '../components/home/StartSection';
import { FeaturesChess } from '../components/home/FeaturesChess';
import { WhyUsGrid } from '../components/home/WhyUsGrid';
import { StatsSection } from '../components/home/StatsSection';
import { Testimonials } from '../components/home/Testimonials';
import { CtaFooter } from '../components/home/CtaFooter';
import '../components/home/home.css';

export default function HomePage() {
  const { user, userProfile } = useAuth();
  return (
    <div className="atlas-home">
      <CinematicHero isAuthenticated={Boolean(user)} displayName={getPreferredDisplayName(user, userProfile)} />
      <div className="atlas-journey">
        <StartSection isAuthenticated={Boolean(user)} />
        <FeaturesChess />
        <WhyUsGrid />
      </div>
      <StatsSection />
      <Testimonials />
      <CtaFooter />
    </div>
  );
}
