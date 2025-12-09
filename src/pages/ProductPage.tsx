import { useParams, Link } from "react-router-dom";
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Helmet } from "react-helmet-async";
import { ArrowLeft, Minus, Plus, Heart, Truck, RotateCcw, Ruler, ShoppingBag, Check, Shield, Package, ChevronLeft, ChevronRight, Loader2, Sparkles } from "lucide-react";
import { fetchProductByHandle, ShopifyProduct } from "@/lib/shopify";
import { useCartStore } from "@/stores/cartStore";
import { toast } from "sonner";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import CartDrawer from "@/components/CartDrawer";
import SizeGuide from "@/components/SizeGuide";

const ProductPage = () => {
  const { handle } = useParams<{ handle: string }>();
  const [product, setProduct] = useState<ShopifyProduct['node'] | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedVariant, setSelectedVariant] = useState<string | null>(null);
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({});
  const [quantity, setQuantity] = useState(1);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [isAddingToCart, setIsAddingToCart] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [isWishlisted, setIsWishlisted] = useState(false);
  
  const { addItem, setOpen } = useCartStore();

  useEffect(() => {
    async function loadProduct() {
      if (!handle) return;
      setLoading(true);
      setImageLoaded(false);
      const data = await fetchProductByHandle(handle);
      setProduct(data);
      
      if (data?.variants?.edges?.[0]) {
        setSelectedVariant(data.variants.edges[0].node.id);
        const options: Record<string, string> = {};
        data.variants.edges[0].node.selectedOptions?.forEach(opt => {
          options[opt.name] = opt.value;
        });
        setSelectedOptions(options);
      }
      setLoading(false);
    }
    loadProduct();
  }, [handle]);

  const handleOptionChange = (optionName: string, value: string) => {
    const newOptions = { ...selectedOptions, [optionName]: value };
    setSelectedOptions(newOptions);

    const matchingVariant = product?.variants.edges.find(v =>
      v.node.selectedOptions?.every(opt => newOptions[opt.name] === opt.value)
    );
    if (matchingVariant) {
      setSelectedVariant(matchingVariant.node.id);
    }
  };

  const handleAddToCart = async () => {
    if (!product || !selectedVariant) return;

    const variant = product.variants.edges.find(v => v.node.id === selectedVariant);
    if (!variant) return;

    setIsAddingToCart(true);
    
    // Simulate a slight delay for better UX feedback
    await new Promise(resolve => setTimeout(resolve, 300));

    addItem({
      product: { node: product },
      variantId: variant.node.id,
      variantTitle: variant.node.title,
      price: variant.node.price,
      quantity,
      selectedOptions: variant.node.selectedOptions || [],
    });

    setIsAddingToCart(false);
    
    toast.success("Added to cart!", {
      description: `${product.title} × ${quantity}`,
      position: "top-center",
    });
    setOpen(true);
  };

  const nextImage = () => {
    if (images.length > 1) {
      setSelectedImageIndex((prev) => (prev + 1) % images.length);
    }
  };

  const prevImage = () => {
    if (images.length > 1) {
      setSelectedImageIndex((prev) => (prev - 1 + images.length) % images.length);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex flex-col items-center gap-4"
        >
          <div className="w-12 h-12 border-2 border-foreground border-t-transparent rounded-full animate-spin" />
          <p className="text-muted-foreground">Loading product...</p>
        </motion.div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="pt-32 text-center px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card inline-block p-8 mb-6"
          >
            <ShoppingBag size={64} className="text-muted-foreground mx-auto" />
          </motion.div>
          <h1 className="text-2xl font-display font-bold mb-4">Product Not Found</h1>
          <p className="text-muted-foreground mb-6">The product you're looking for doesn't exist or has been removed.</p>
          <Link to="/" className="glass-btn-primary inline-block">
            Back to Shop
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  const images = product.images?.edges || [];
  const currentVariant = product.variants.edges.find(v => v.node.id === selectedVariant);
  const price = currentVariant?.node.price || product.priceRange.minVariantPrice;
  const isAvailable = currentVariant?.node.availableForSale !== false;

  return (
    <>
      <Helmet>
        <title>{product.title} | YEOUBI</title>
        <meta name="description" content={product.description?.slice(0, 160) || `Shop ${product.title} at YEOUBI`} />
      </Helmet>

      <div className="min-h-screen bg-background text-foreground">
        <Header />
        <CartDrawer />

        <main className="pt-28 pb-16">
          <div className="container-wide px-4 md:px-8">
            {/* Breadcrumb */}
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-8"
            >
              <Link
                to="/"
                className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors group"
              >
                <ArrowLeft size={18} className="group-hover:-translate-x-1 transition-transform" />
                <span>Back to Shop</span>
              </Link>
            </motion.div>

            <div className="grid lg:grid-cols-2 gap-8 lg:gap-16">
              {/* Images */}
              <motion.div
                initial={{ opacity: 0, x: -40 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.6 }}
              >
                <div className="glass-card aspect-square overflow-hidden mb-4 relative group">
                  <AnimatePresence mode="wait">
                    {images[selectedImageIndex] ? (
                      <motion.img
                        key={selectedImageIndex}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: imageLoaded ? 1 : 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.3 }}
                        src={images[selectedImageIndex].node.url}
                        alt={images[selectedImageIndex].node.altText || product.title}
                        className="w-full h-full object-cover"
                        onLoad={() => setImageLoaded(true)}
                      />
                    ) : (
                      <div className="w-full h-full bg-muted flex items-center justify-center">
                        <ShoppingBag size={64} className="text-muted-foreground" />
                      </div>
                    )}
                  </AnimatePresence>
                  
                  {/* Image Navigation */}
                  {images.length > 1 && (
                    <>
                      <button
                        onClick={prevImage}
                        className="absolute left-4 top-1/2 -translate-y-1/2 glass p-2 rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:bg-muted"
                      >
                        <ChevronLeft size={24} />
                      </button>
                      <button
                        onClick={nextImage}
                        className="absolute right-4 top-1/2 -translate-y-1/2 glass p-2 rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:bg-muted"
                      >
                        <ChevronRight size={24} />
                      </button>
                      
                      {/* Image Dots */}
                      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
                        {images.map((_, index) => (
                          <button
                            key={index}
                            onClick={() => setSelectedImageIndex(index)}
                            className={`w-2 h-2 rounded-full transition-all ${
                              selectedImageIndex === index 
                                ? 'bg-foreground w-6' 
                                : 'bg-foreground/40 hover:bg-foreground/60'
                            }`}
                          />
                        ))}
                      </div>
                    </>
                  )}
                </div>
                
                {/* Thumbnails */}
                {images.length > 1 && (
                  <div className="grid grid-cols-4 gap-2">
                    {images.slice(0, 4).map((img, index) => (
                      <motion.button
                        key={index}
                        onClick={() => setSelectedImageIndex(index)}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        className={`glass-card aspect-square overflow-hidden p-0 transition-all ${
                          selectedImageIndex === index 
                            ? 'ring-2 ring-foreground ring-offset-2 ring-offset-background' 
                            : 'opacity-60 hover:opacity-100'
                        }`}
                      >
                        <img
                          src={img.node.url}
                          alt={img.node.altText || ''}
                          className="w-full h-full object-cover"
                        />
                      </motion.button>
                    ))}
                  </div>
                )}
              </motion.div>

              {/* Details */}
              <motion.div
                initial={{ opacity: 0, x: 40 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.6 }}
                className="space-y-6"
              >
                {/* Brand & Title */}
                <div>
                  <p className="text-caption mb-2 flex items-center gap-2">
                    <Sparkles size={14} className="text-red-accent" />
                    YEOUBI
                  </p>
                  <h1 className="text-3xl md:text-4xl font-display font-bold mb-4">
                    {product.title}
                  </h1>
                  <div className="flex items-baseline gap-3">
                    <span className="text-3xl font-display font-bold">
                      {price.currencyCode} {parseFloat(price.amount).toFixed(2)}
                    </span>
                    {!isAvailable && (
                      <span className="text-sm text-destructive">Out of Stock</span>
                    )}
                  </div>
                </div>

                {/* Description */}
                {product.description && (
                  <p className="text-body leading-relaxed">{product.description}</p>
                )}

                {/* Options */}
                {product.options?.map((option) => (
                  <div key={option.name}>
                    <div className="flex items-center justify-between mb-3">
                      <span className="font-medium">
                        {option.name}: <span className="text-muted-foreground">{selectedOptions[option.name]}</span>
                      </span>
                      {option.name.toLowerCase() === 'size' && (
                        <button
                          onClick={() => setSizeGuideOpen(true)}
                          className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
                        >
                          <Ruler size={14} />
                          Size Guide
                        </button>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {option.values.map((value) => {
                        const isSelected = selectedOptions[option.name] === value;
                        return (
                          <motion.button
                            key={value}
                            onClick={() => handleOptionChange(option.name, value)}
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            className={`px-5 py-2.5 rounded-full text-sm font-medium transition-all ${
                              isSelected
                                ? 'bg-foreground text-background shadow-lg'
                                : 'glass hover:bg-muted'
                            }`}
                          >
                            {value}
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>
                ))}

                {/* Quantity */}
                <div>
                  <span className="font-medium mb-3 block">Quantity</span>
                  <div className="flex items-center gap-4">
                    <div className="glass rounded-full flex items-center overflow-hidden">
                      <motion.button
                        onClick={() => setQuantity(Math.max(1, quantity - 1))}
                        whileTap={{ scale: 0.9 }}
                        className="p-3 hover:bg-muted transition-colors"
                        disabled={quantity <= 1}
                      >
                        <Minus size={18} />
                      </motion.button>
                      <motion.span 
                        key={quantity}
                        initial={{ scale: 0.8 }}
                        animate={{ scale: 1 }}
                        className="w-12 text-center font-medium text-lg"
                      >
                        {quantity}
                      </motion.span>
                      <motion.button
                        onClick={() => setQuantity(quantity + 1)}
                        whileTap={{ scale: 0.9 }}
                        className="p-3 hover:bg-muted transition-colors"
                      >
                        <Plus size={18} />
                      </motion.button>
                    </div>
                    <span className="text-muted-foreground text-sm">
                      Total: {price.currencyCode} {(parseFloat(price.amount) * quantity).toFixed(2)}
                    </span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-4">
                  <motion.button
                    onClick={handleAddToCart}
                    disabled={isAddingToCart || !isAvailable}
                    whileHover={{ scale: isAvailable ? 1.02 : 1 }}
                    whileTap={{ scale: isAvailable ? 0.98 : 1 }}
                    className="glass-btn-primary flex-1 flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isAddingToCart ? (
                      <>
                        <Loader2 size={20} className="animate-spin" />
                        Adding...
                      </>
                    ) : (
                      <>
                        <ShoppingBag size={20} />
                        {isAvailable ? 'Add to Cart' : 'Out of Stock'}
                      </>
                    )}
                  </motion.button>
                  <motion.button 
                    onClick={() => setIsWishlisted(!isWishlisted)}
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    className={`glass p-4 rounded-full transition-colors ${
                      isWishlisted ? 'bg-red-accent/20 text-red-accent' : 'hover:bg-muted'
                    }`}
                  >
                    <Heart size={20} fill={isWishlisted ? 'currentColor' : 'none'} />
                  </motion.button>
                </div>

                {/* Trust Badges */}
                <div className="grid grid-cols-3 gap-4 pt-6 border-t border-border">
                  <div className="glass-card text-center p-4">
                    <Truck size={24} className="mx-auto mb-2 text-muted-foreground" />
                    <p className="text-xs font-medium">Free Shipping</p>
                    <p className="text-xs text-muted-foreground">Over ₹999</p>
                  </div>
                  <div className="glass-card text-center p-4">
                    <RotateCcw size={24} className="mx-auto mb-2 text-muted-foreground" />
                    <p className="text-xs font-medium">Easy Returns</p>
                    <p className="text-xs text-muted-foreground">7 Days</p>
                  </div>
                  <div className="glass-card text-center p-4">
                    <Shield size={24} className="mx-auto mb-2 text-muted-foreground" />
                    <p className="text-xs font-medium">Secure Pay</p>
                    <p className="text-xs text-muted-foreground">100% Safe</p>
                  </div>
                </div>

                {/* Features List */}
                <div className="space-y-3">
                  <div className="flex items-center gap-3 text-sm">
                    <Check size={16} className="text-green-500" />
                    <span>Premium quality fabric</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm">
                    <Check size={16} className="text-green-500" />
                    <span>True to size fit</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm">
                    <Check size={16} className="text-green-500" />
                    <span>Pan India delivery</span>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </main>

        <Footer />
        <SizeGuide isOpen={sizeGuideOpen} onClose={() => setSizeGuideOpen(false)} />
      </div>
    </>
  );
};

export default ProductPage;
