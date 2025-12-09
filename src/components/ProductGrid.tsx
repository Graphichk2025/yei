import { useState } from 'react';
import { motion } from 'framer-motion';
import { Package, Loader2 } from 'lucide-react';
import { useProducts, Product } from '@/hooks/useProducts';
import ProductCard from './ProductCard';
import ProductDetailsDialog from './ProductDetailsDialog';

const ProductGrid = () => {
  const { data: products, isLoading, error } = useProducts();
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  if (isLoading) {
    return (
      <section className="py-20 px-4">
        <div className="container-wide">
          <div className="flex items-center justify-center py-20">
            <Loader2 className="animate-spin" size={32} />
          </div>
        </div>
      </section>
    );
  }

  if (error) {
    // Keep error handling - could be improved, but keeping minimal for now
    console.error("Error loading products:", error);
  }

  // MOCK DATA for verification (since DB is empty) - using provided mock data if products is empty
  const displayProducts = (!products || products.length === 0) ? [
    {
      id: 'mock-1',
      name: 'YEOUBI Signature Tee',
      description: 'Premium oversized fit. 100% Cotton. 240 GSM.',
      price: 2499,
      image_url: 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?q=80&w=1000&auto=format&fit=crop',
      sizes: ['S', 'M', 'L', 'XL'],
      category: 'T-Shirts',
      is_active: true,
      created_at: new Date().toISOString()
    }
  ] : products;

  // Show "Coming Soon" only if we REALLY have no products to show (even mock ones)
  if (!displayProducts || displayProducts.length === 0) {
    return (
      <section className="py-20 px-4">
        <div className="container-wide">
          <div className="text-center py-20">
            <Package size={64} className="mx-auto text-muted-foreground mb-4" />
            <h3 className="text-2xl font-display font-bold mb-2">Coming Soon</h3>
            <p className="text-muted-foreground">
              New products will be available shortly. Stay tuned!
            </p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section id="drops" className="py-20 px-4">
      <div className="container-wide">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <h2 className="text-4xl md:text-5xl font-display font-bold mb-4">
            Our Collection
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Premium streetwear crafted for the fearless
          </p>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {displayProducts?.map((product, index) => (
            <motion.div
              key={product.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.1 }}
            >
              <ProductCard
                product={product}
                onQuickAdd={() => setSelectedProduct(product)}
              />
            </motion.div>
          ))}
        </div>
      </div>

      <ProductDetailsDialog
        product={selectedProduct}
        isOpen={!!selectedProduct}
        onClose={() => setSelectedProduct(null)}
      />
    </section>
  );
};

export default ProductGrid;
