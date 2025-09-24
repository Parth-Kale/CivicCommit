import CTASection from '@/components/CTASection';
import Footer from '@/components/Footer';
import DirectoryPage from '@/components/public-directory';

export default function Directory() {
  return (
  <div className="min-h-screen bg-zinc-100 overflow-hidden">
  <DirectoryPage/>
  <CTASection />
  <Footer />
  </div>
);
  
}