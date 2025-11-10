'use client';

import Navigation from '@/components/Navigation';
import HeroSection from '@/components/HeroSection';
import PublicDirectorySection from '@/components/PublicDirectorySection';
import HowItWorksSection from '@/components/HowItWorksSection';
import WhyCivicCommitSection from '@/components/WhyCivicCommitSection';
import CTASection from '@/components/CTASection';
import Footer from '@/components/Footer';
import PoweredByArkiv from '@/components/Arkiv'

const HomePage = () => {
  return (
    <div className="min-h-screen bg-zinc-100 overflow-hidden">
     <Navigation />
     <HeroSection />
     <PublicDirectorySection />
     <HowItWorksSection />
     <PoweredByArkiv/>
     <WhyCivicCommitSection />
     <CTASection />
    <Footer />
    </div>
  );
};

export default HomePage;