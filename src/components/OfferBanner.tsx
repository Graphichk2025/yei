import { motion } from 'framer-motion';
import { useOffers } from '@/hooks/useOffers';
import { Sparkles } from 'lucide-react';

const OfferBanner = () => {
  const { data: offers } = useOffers();
  const activeOffer = offers?.[0];

  if (!activeOffer) return null;

  return (
    <motion.div
      initial={{ y: -50, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className="fixed top-0 left-0 right-0 z-[60] bg-gradient-to-r from-red-accent via-red-accent/90 to-red-accent text-white py-2 px-4"
    >
      <div className="container-wide flex items-center justify-center gap-2 text-sm font-medium">
        <Sparkles size={16} className="animate-pulse" />
        <span>{activeOffer.title}</span>
        {activeOffer.description && (
          <span className="hidden sm:inline">- {activeOffer.description}</span>
        )}
        <Sparkles size={16} className="animate-pulse" />
      </div>
    </motion.div>
  );
};

export default OfferBanner;
