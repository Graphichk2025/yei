// import { motion } from "framer-motion";
import { ShoppingBag, Heart } from "lucide-react";
import { Product } from "@/hooks/useProducts";

interface ProductCardProps {
  product: Product;
  delay?: number;
  onQuickAdd: () => void;
}

const ProductCard = ({
  product,
  delay = 0,
  onQuickAdd,
}: ProductCardProps) => {
  const { name, price, image_url } = product;
  // TODO: Add originalPrice and badge to Product interface or handle them if needed

  return (
    <div
      className="group"
    >
      <div className="glass-card-hover relative overflow-hidden aspect-[3/4] mb-4">
        {/* Badge - Placeholder logic since badge isn't in Product yet */}
        {/* {badge && (
          <div className="absolute top-4 left-4 z-10">
            <span className="badge-new">
              New
            </span>
          </div>
        )} */}

        {/* Quick Actions */}
        <div className="absolute top-4 right-4 z-10 flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <button className="glass p-2 rounded-full hover:bg-muted transition-colors">
            <Heart size={18} />
          </button>
        </div>

        {/* Image */}
        <div
          className="w-full h-full cursor-pointer"
          onClick={onQuickAdd}
        >
          <img
            src={image_url || "/placeholder.svg"}
            alt={name}
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
        </div>

        {/* Quick Add */}
        <div
          onClick={(e) => {
            e.stopPropagation();
            onQuickAdd();
          }}
          className="absolute bottom-0 left-0 right-0 glass-strong py-4 flex items-center justify-center gap-2 
                     opacity-0 group-hover:opacity-100 translate-y-full group-hover:translate-y-0 
                     transition-all duration-300 transform cursor-pointer hover:bg-white/90"
        >
          <ShoppingBag size={18} />
          <span className="text-sm font-medium">Quick Add</span>
        </div>
      </div>

      {/* Info */}
      <div className="space-y-2">
        <h3 className="font-display font-medium text-lg group-hover:text-muted-foreground transition-colors">
          {name}
        </h3>
        <div className="flex items-center gap-3">
          <span className="text-lg font-semibold">₹{price.toLocaleString()}</span>
          {/* {originalPrice && (
            <span className="text-muted-foreground line-through text-sm">
              ₹{originalPrice.toLocaleString()}
            </span>
          )} */}
        </div>
        {/* Color Options */}
        <div className="flex gap-2 pt-1">
          <button className="w-4 h-4 rounded-full bg-foreground border border-border" />
          <button className="w-4 h-4 rounded-full bg-muted border border-border" />
        </div>
      </div>
    </div>
  );
};

export default ProductCard;
