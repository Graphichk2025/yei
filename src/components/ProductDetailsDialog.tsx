import { useState, useEffect } from "react";
import { Product } from "@/hooks/useProducts";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useCartStore } from "@/stores/cartStore";
import { useToast } from "@/components/ui/use-toast";

interface ProductDetailsDialogProps {
    product: Product | null;
    isOpen: boolean;
    onClose: () => void;
}

const ProductDetailsDialog = ({ product, isOpen, onClose }: ProductDetailsDialogProps) => {
    const [selectedSize, setSelectedSize] = useState<string>("");
    const addItem = useCartStore((state) => state.addItem);
    const { toast } = useToast();

    useEffect(() => {
        if (isOpen) {
            setSelectedSize(""); // Reset size when connected
        }
    }, [isOpen]);

    if (!product) return null;

    const handleAddToCart = () => {
        if (!selectedSize) {
            toast({
                title: "Please select a size",
                description: "You must choose a size before adding to cart.",
                variant: "destructive",
            });
            return;
        }

        addItem({
            product,
            size: selectedSize,
            quantity: 1,
        });

        toast({
            title: "Added to cart",
            description: `${product.name} (${selectedSize}) has been added to your cart.`,
        });

        onClose();
    };

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="max-w-3xl p-0 overflow-hidden bg-background">
                <div className="grid grid-cols-1 md:grid-cols-2">
                    {/* Image Section */}
                    <div className="aspect-square md:aspect-auto h-full relative bg-muted">
                        <img
                            src={product.image_url || "/placeholder.svg"}
                            alt={product.name}
                            className="w-full h-full object-cover"
                        />
                    </div>

                    {/* Details Section */}
                    <div className="p-6 md:p-8 flex flex-col gap-6">
                        <div>
                            <h2 className="text-2xl md:text-3xl font-display font-bold mb-2">
                                {product.name}
                            </h2>
                            <p className="text-xl font-medium text-muted-foreground">
                                ₹{product.price.toLocaleString()}
                            </p>
                        </div>

                        <div className="space-y-4">
                            <h3 className="font-medium">Description</h3>
                            <p className="text-muted-foreground text-sm leading-relaxed">
                                {product.description || "No description available for this premium item."}
                            </p>
                        </div>

                        <div className="space-y-4">
                            <h3 className="font-medium">Select Size</h3>
                            <div className="flex flex-wrap gap-2">
                                {product.sizes && product.sizes.length > 0 ? (
                                    product.sizes.map((size) => (
                                        <button
                                            key={size}
                                            onClick={() => setSelectedSize(size)}
                                            className={`
                        h-10 min-w-10 px-3 rounded-md border text-sm font-medium transition-all
                        ${selectedSize === size
                                                    ? "bg-foreground text-background border-foreground"
                                                    : "bg-background text-foreground border-border hover:border-foreground/50"
                                                }
                      `}
                                        >
                                            {size}
                                        </button>
                                    ))
                                ) : (
                                    <p className="text-sm text-yellow-500">No sizes available</p>
                                )}
                            </div>
                        </div>

                        <div className="mt-auto pt-6">
                            <Button
                                onClick={handleAddToCart}
                                className="w-full h-12 text-base"
                                disabled={!product.sizes || product.sizes.length === 0}
                            >
                                Add to Cart
                            </Button>
                        </div>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
};

export default ProductDetailsDialog;
