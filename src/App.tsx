import { ConnectSection } from './components/ConnectSection';
import { PortalFooter } from './components/PortalFooter';
import { PortalHeader } from './components/PortalHeader';
import { ProductPhotoTool } from './components/ProductPhotoTool';
import { SeoContentSections } from './components/SeoContentSections';

export default function App() {
  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#1A1917]">
      <PortalHeader />
      <main className="flex-1">
        <ProductPhotoTool />
        <SeoContentSections />
      </main>
      <PortalFooter />
      <ConnectSection />
    </div>
  );
}
