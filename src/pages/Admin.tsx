import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Users, Tag, Package, LogOut, Loader2,
  Plus, Trash2, Check, X, Download, MessageCircle,
  Upload, Image, Sparkles, Eye, EyeOff
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface Profile {
  id: string;
  user_id: string;
  email: string;
  full_name: string | null;
  created_at: string;
}

interface CouponCode {
  id: string;
  code: string;
  discount_percent: number;
  is_active: boolean;
  usage_limit: number | null;
  used_count: number;
  expires_at: string | null;
}

interface Product {
  id: string;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  sizes: string[];
  category: string | null;
  is_active: boolean;
  created_at: string;
}

interface Booking {
  id: string;
  product_name: string;
  product_price: number;
  quantity: number;
  size: string | null;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  customer_address: string;
  remarks: string | null;
  coupon_code: string | null;
  discount_percent: number;
  total_amount: number;
  status: string;
  created_at: string;
}

interface Message {
  id: string;
  name: string;
  phone: string | null;
  email: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

interface Offer {
  id: string;
  title: string;
  description: string | null;
  discount_percent: number | null;
  is_active: boolean;
  created_at: string;
}

type AdminTab = 'products' | 'bookings' | 'coupons' | 'messages' | 'offers';

const Admin = () => {
  const { user, isAdmin, loading, signOut } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<AdminTab>('products');
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [coupons, setCoupons] = useState<CouponCode[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);

  // Product form
  const [showProductForm, setShowProductForm] = useState(false);
  const [productForm, setProductForm] = useState({
    name: '',
    description: '',
    price: '',
    category: '',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
  });
  const [productImage, setProductImage] = useState<File | null>(null);
  const [uploadingProduct, setUploadingProduct] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Coupon form
  const [showCouponForm, setShowCouponForm] = useState(false);
  const [couponForm, setCouponForm] = useState({
    code: '',
    discount_percent: 10,
    usage_limit: '',
    expires_at: ''
  });

  // Offer form
  const [showOfferForm, setShowOfferForm] = useState(false);
  const [offerForm, setOfferForm] = useState({
    title: '',
    description: '',
    discount_percent: '',
  });

  useEffect(() => {
    if (!loading && !user) {
      navigate('/auth');
    } else if (!loading && user && !isAdmin) {
      toast.error('Access denied. Admin privileges required.');
      navigate('/');
    }
  }, [user, isAdmin, loading, navigate]);



  const fetchUnreadCount = useCallback(async () => {
    const { count } = await supabase
      .from('messages')
      .select('*', { count: 'exact', head: true })
      .eq('is_read', false);
    setUnreadCount(count || 0);
  }, []);

  const fetchData = useCallback(async () => {
    setLoadingData(true);
    try {
      if (activeTab === 'products') {
        const { data, error } = await supabase
          .from('products')
          .select('*')
          .order('created_at', { ascending: false });
        if (!error && data) setProducts(data);
      } else if (activeTab === 'bookings') {
        const { data, error } = await supabase
          .from('bookings')
          .select('*')
          .order('created_at', { ascending: false });
        if (!error && data) setBookings(data);
      } else if (activeTab === 'coupons') {
        const { data, error } = await supabase
          .from('coupon_codes')
          .select('*')
          .order('created_at', { ascending: false });
        if (!error && data) setCoupons(data);
      } else if (activeTab === 'messages') {
        const { data, error } = await supabase
          .from('messages')
          .select('*')
          .order('created_at', { ascending: false });
        if (!error && data) setMessages(data);
      } else if (activeTab === 'offers') {
        const { data, error } = await supabase
          .from('offers')
          .select('*')
          .order('created_at', { ascending: false });
        if (!error && data) setOffers(data);
      }
    } finally {
      setLoadingData(false);
    }
  }, [activeTab]);

  useEffect(() => {
    if (isAdmin) {
      fetchData();
      fetchUnreadCount();
    }
  }, [isAdmin, fetchData, fetchUnreadCount]);

  // Product functions
  const handleCreateProduct = async () => {
    if (!productForm.name || !productForm.price) {
      toast.error('Please fill in required fields');
      return;
    }

    setUploadingProduct(true);
    try {
      let imageUrl = null;

      if (productImage) {
        const fileExt = productImage.name.split('.').pop();
        const fileName = `${Date.now()}.${fileExt}`;

        const { error: uploadError, data } = await supabase.storage
          .from('products')
          .upload(fileName, productImage);

        if (uploadError) throw uploadError;

        const { data: urlData } = supabase.storage
          .from('products')
          .getPublicUrl(fileName);

        imageUrl = urlData.publicUrl;
      }

      const { error } = await supabase.from('products').insert({
        name: productForm.name,
        description: productForm.description || null,
        price: parseFloat(productForm.price),
        category: productForm.category || null,
        sizes: productForm.sizes,
        image_url: imageUrl,
        is_active: true,
      });

      if (error) throw error;

      toast.success('Product created successfully');
      setShowProductForm(false);
      setProductForm({ name: '', description: '', price: '', category: '', sizes: ['S', 'M', 'L', 'XL', 'XXL'] });
      setProductImage(null);
      fetchData();
    } catch (error) {
      console.error('Error creating product:', error);
      toast.error('Failed to create product');
    } finally {
      setUploadingProduct(false);
    }
  };

  const toggleProductStatus = async (id: string, currentStatus: boolean) => {
    const { error } = await supabase
      .from('products')
      .update({ is_active: !currentStatus })
      .eq('id', id);

    if (!error) {
      toast.success(`Product ${!currentStatus ? 'activated' : 'deactivated'}`);
      fetchData();
    }
  };

  const deleteProduct = async (id: string) => {
    const { error } = await supabase.from('products').delete().eq('id', id);
    if (!error) {
      toast.success('Product deleted');
      fetchData();
    }
  };

  // Coupon functions
  const handleCreateCoupon = async () => {
    if (!couponForm.code || !couponForm.discount_percent) {
      toast.error('Please fill in required fields');
      return;
    }

    const { error } = await supabase.from('coupon_codes').insert({
      code: couponForm.code.toUpperCase(),
      discount_percent: couponForm.discount_percent,
      usage_limit: couponForm.usage_limit ? parseInt(couponForm.usage_limit) : null,
      expires_at: couponForm.expires_at || null
    });

    if (error) {
      toast.error('Failed to create coupon');
    } else {
      toast.success('Coupon created successfully');
      setShowCouponForm(false);
      setCouponForm({ code: '', discount_percent: 10, usage_limit: '', expires_at: '' });
      fetchData();
    }
  };

  const toggleCouponStatus = async (id: string, currentStatus: boolean) => {
    const { error } = await supabase
      .from('coupon_codes')
      .update({ is_active: !currentStatus })
      .eq('id', id);

    if (!error) {
      toast.success(`Coupon ${!currentStatus ? 'activated' : 'deactivated'}`);
      fetchData();
    }
  };

  const deleteCoupon = async (id: string) => {
    const { error } = await supabase.from('coupon_codes').delete().eq('id', id);
    if (!error) {
      toast.success('Coupon deleted');
      fetchData();
    }
  };

  // Offer functions
  const handleCreateOffer = async () => {
    if (!offerForm.title) {
      toast.error('Please enter offer title');
      return;
    }

    const { error } = await supabase.from('offers').insert({
      title: offerForm.title,
      description: offerForm.description || null,
      discount_percent: offerForm.discount_percent ? parseInt(offerForm.discount_percent) : null,
      is_active: true,
    });

    if (error) {
      toast.error('Failed to create offer');
    } else {
      toast.success('Offer created successfully');
      setShowOfferForm(false);
      setOfferForm({ title: '', description: '', discount_percent: '' });
      fetchData();
    }
  };

  const toggleOfferStatus = async (id: string, currentStatus: boolean) => {
    const { error } = await supabase
      .from('offers')
      .update({ is_active: !currentStatus })
      .eq('id', id);

    if (!error) {
      toast.success(`Offer ${!currentStatus ? 'activated' : 'deactivated'}`);
      fetchData();
    }
  };

  const deleteOffer = async (id: string) => {
    const { error } = await supabase.from('offers').delete().eq('id', id);
    if (!error) {
      toast.success('Offer deleted');
      fetchData();
    }
  };

  // Message functions
  const markMessageRead = async (id: string, isRead: boolean) => {
    await supabase.from('messages').update({ is_read: !isRead }).eq('id', id);
    fetchData();
    fetchUnreadCount();
  };

  // CSV Export
  const downloadBookingsCSV = () => {
    const headers = ['ID', 'Product', 'Price', 'Quantity', 'Size', 'Customer Name', 'Phone', 'Email', 'Address', 'Remarks', 'Coupon', 'Discount %', 'Total', 'Status', 'Date'];
    const rows = bookings.map(b => [
      b.id,
      b.product_name,
      b.product_price,
      b.quantity,
      b.size || '',
      b.customer_name,
      b.customer_phone,
      b.customer_email,
      b.customer_address.replace(/,/g, ';'),
      b.remarks?.replace(/,/g, ';') || '',
      b.coupon_code || '',
      b.discount_percent,
      b.total_amount,
      b.status,
      new Date(b.created_at).toLocaleDateString(),
    ]);

    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bookings_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  if (loading || !isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="animate-spin" size={32} />
      </div>
    );
  }

  const tabs = [
    { id: 'products' as AdminTab, label: 'Products', icon: Package },
    { id: 'bookings' as AdminTab, label: 'Bookings', icon: Users },
    { id: 'coupons' as AdminTab, label: 'Coupons', icon: Tag },
    { id: 'messages' as AdminTab, label: 'Messages', icon: MessageCircle, badge: unreadCount },
    { id: 'offers' as AdminTab, label: 'Offers', icon: Sparkles },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="glass-strong border-b border-border sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h1 className="text-2xl font-display font-bold">Admin Panel</h1>
            <span className="text-sm text-muted-foreground bg-red-accent/20 text-red-accent px-2 py-1 rounded">
              Admin
            </span>
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate('/')}
              className="text-sm text-muted-foreground hover:text-foreground"
            >
              View Store
            </button>
            <button
              onClick={handleSignOut}
              className="flex items-center gap-2 glass px-4 py-2 rounded-lg hover:bg-muted transition-colors"
            >
              <LogOut size={18} />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Tabs */}
        <div className="flex gap-2 mb-8 flex-wrap">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors relative ${activeTab === tab.id
                ? 'bg-foreground text-background'
                : 'glass hover:bg-muted'
                }`}
            >
              <tab.icon size={18} />
              {tab.label}
              {tab.badge && tab.badge > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-accent text-white text-xs rounded-full flex items-center justify-center">
                  {tab.badge}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Content */}
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card"
        >
          {loadingData ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="animate-spin" size={32} />
            </div>
          ) : (
            <>
              {/* Products Tab */}
              {activeTab === 'products' && (
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-xl font-bold">Products</h2>
                    <button
                      onClick={() => setShowProductForm(!showProductForm)}
                      className="flex items-center gap-2 glass-btn-primary"
                    >
                      <Plus size={18} />
                      Add Product
                    </button>
                  </div>

                  {showProductForm && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      className="glass p-6 rounded-lg mb-6"
                    >
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <input
                          type="text"
                          placeholder="Product Name *"
                          value={productForm.name}
                          onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                          className="glass px-4 py-2 rounded-lg"
                        />
                        <input
                          type="number"
                          placeholder="Price (₹) *"
                          value={productForm.price}
                          onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
                          className="glass px-4 py-2 rounded-lg"
                        />
                        <input
                          type="text"
                          placeholder="Category"
                          value={productForm.category}
                          onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                          className="glass px-4 py-2 rounded-lg"
                        />
                        <div className="flex items-center gap-2">
                          <input
                            type="file"
                            ref={fileInputRef}
                            accept="image/*"
                            onChange={(e) => setProductImage(e.target.files?.[0] || null)}
                            className="hidden"
                          />
                          <button
                            onClick={() => fileInputRef.current?.click()}
                            className="flex-1 glass px-4 py-2 rounded-lg flex items-center gap-2 justify-center hover:bg-muted"
                          >
                            <Upload size={18} />
                            {productImage ? productImage.name : 'Upload Image'}
                          </button>
                          {productImage && (
                            <button
                              onClick={() => setProductImage(null)}
                              className="p-2 glass rounded-lg hover:bg-muted"
                            >
                              <X size={18} />
                            </button>
                          )}
                        </div>
                        <textarea
                          placeholder="Description"
                          value={productForm.description}
                          onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                          className="glass px-4 py-2 rounded-lg md:col-span-2"
                          rows={2}
                        />
                      </div>
                      <div className="flex gap-2 mt-4">
                        <button
                          onClick={handleCreateProduct}
                          disabled={uploadingProduct}
                          className="glass-btn-primary flex items-center gap-2"
                        >
                          {uploadingProduct && <Loader2 size={16} className="animate-spin" />}
                          Create Product
                        </button>
                        <button
                          onClick={() => setShowProductForm(false)}
                          className="glass px-4 py-2 rounded-lg hover:bg-muted"
                        >
                          Cancel
                        </button>
                      </div>
                    </motion.div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {products.map((product) => (
                      <div key={product.id} className="glass p-4 rounded-lg">
                        <div className="aspect-square bg-muted rounded-lg mb-3 overflow-hidden">
                          {product.image_url ? (
                            <img src={product.image_url} alt={product.name} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <Image size={32} className="text-muted-foreground" />
                            </div>
                          )}
                        </div>
                        <h3 className="font-bold">{product.name}</h3>
                        <p className="text-muted-foreground text-sm line-clamp-2">{product.description}</p>
                        <p className="text-lg font-bold mt-2">₹{product.price}</p>
                        <div className="flex gap-2 mt-3">
                          <button
                            onClick={() => toggleProductStatus(product.id, product.is_active)}
                            className={`flex-1 flex items-center justify-center gap-1 py-2 rounded-lg text-sm ${product.is_active ? 'glass hover:bg-muted' : 'bg-green-500/20 text-green-500'
                              }`}
                          >
                            {product.is_active ? <EyeOff size={14} /> : <Eye size={14} />}
                            {product.is_active ? 'Hide' : 'Show'}
                          </button>
                          <button
                            onClick={() => deleteProduct(product.id)}
                            className="p-2 glass rounded-lg hover:bg-red-accent/20 text-red-accent"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                    ))}
                    {products.length === 0 && (
                      <div className="col-span-full text-center py-12 text-muted-foreground">
                        No products yet. Add your first product!
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Bookings Tab */}
              {activeTab === 'bookings' && (
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-xl font-bold">Bookings</h2>
                    <button
                      onClick={downloadBookingsCSV}
                      disabled={bookings.length === 0}
                      className="flex items-center gap-2 glass-btn-primary disabled:opacity-50"
                    >
                      <Download size={18} />
                      Download CSV
                    </button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-border text-left">
                          <th className="pb-4 font-medium">Product</th>
                          <th className="pb-4 font-medium">Customer</th>
                          <th className="pb-4 font-medium">Contact</th>
                          <th className="pb-4 font-medium">Size</th>
                          <th className="pb-4 font-medium">Total</th>
                          <th className="pb-4 font-medium">Status</th>
                          <th className="pb-4 font-medium">Date</th>
                        </tr>
                      </thead>
                      <tbody>
                        {bookings.map((booking) => (
                          <tr key={booking.id} className="border-b border-border/50">
                            <td className="py-4">{booking.product_name}</td>
                            <td className="py-4">
                              <div>{booking.customer_name}</div>
                              <div className="text-xs text-muted-foreground">{booking.customer_address.substring(0, 30)}...</div>
                            </td>
                            <td className="py-4">
                              <div>{booking.customer_phone}</div>
                              <div className="text-xs text-muted-foreground">{booking.customer_email}</div>
                            </td>
                            <td className="py-4">{booking.size}</td>
                            <td className="py-4 font-bold">₹{booking.total_amount}</td>
                            <td className="py-4">
                              <span className="px-2 py-1 rounded text-xs bg-yellow-500/20 text-yellow-500">
                                {booking.status}
                              </span>
                            </td>
                            <td className="py-4 text-muted-foreground">
                              {new Date(booking.created_at).toLocaleDateString()}
                            </td>
                          </tr>
                        ))}
                        {bookings.length === 0 && (
                          <tr>
                            <td colSpan={7} className="py-8 text-center text-muted-foreground">
                              No bookings yet
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Coupons Tab */}
              {activeTab === 'coupons' && (
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-xl font-bold">Coupon Codes</h2>
                    <button
                      onClick={() => setShowCouponForm(!showCouponForm)}
                      className="flex items-center gap-2 glass-btn-primary"
                    >
                      <Plus size={18} />
                      Add Coupon
                    </button>
                  </div>

                  {showCouponForm && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      className="glass p-4 rounded-lg mb-6"
                    >
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <input
                          type="text"
                          placeholder="Code (e.g., SUMMER20)"
                          value={couponForm.code}
                          onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value })}
                          className="glass px-4 py-2 rounded-lg"
                        />
                        <input
                          type="number"
                          placeholder="Discount %"
                          value={couponForm.discount_percent}
                          onChange={(e) => setCouponForm({ ...couponForm, discount_percent: parseInt(e.target.value) })}
                          className="glass px-4 py-2 rounded-lg"
                          min="1"
                          max="100"
                        />
                        <input
                          type="number"
                          placeholder="Usage limit (optional)"
                          value={couponForm.usage_limit}
                          onChange={(e) => setCouponForm({ ...couponForm, usage_limit: e.target.value })}
                          className="glass px-4 py-2 rounded-lg"
                        />
                        <input
                          type="date"
                          placeholder="Expires (optional)"
                          value={couponForm.expires_at}
                          onChange={(e) => setCouponForm({ ...couponForm, expires_at: e.target.value })}
                          className="glass px-4 py-2 rounded-lg"
                        />
                      </div>
                      <div className="flex gap-2 mt-4">
                        <button onClick={handleCreateCoupon} className="glass-btn-primary">
                          Create Coupon
                        </button>
                        <button
                          onClick={() => setShowCouponForm(false)}
                          className="glass px-4 py-2 rounded-lg hover:bg-muted"
                        >
                          Cancel
                        </button>
                      </div>
                    </motion.div>
                  )}

                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-border text-left">
                          <th className="pb-4 font-medium">Code</th>
                          <th className="pb-4 font-medium">Discount</th>
                          <th className="pb-4 font-medium">Usage</th>
                          <th className="pb-4 font-medium">Status</th>
                          <th className="pb-4 font-medium">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {coupons.map((coupon) => (
                          <tr key={coupon.id} className="border-b border-border/50">
                            <td className="py-4 font-mono font-bold">{coupon.code}</td>
                            <td className="py-4">{coupon.discount_percent}%</td>
                            <td className="py-4 text-muted-foreground">
                              {coupon.used_count} / {coupon.usage_limit || '∞'}
                            </td>
                            <td className="py-4">
                              <span
                                className={`px-2 py-1 rounded text-xs ${coupon.is_active
                                  ? 'bg-green-500/20 text-green-500'
                                  : 'bg-muted text-muted-foreground'
                                  }`}
                              >
                                {coupon.is_active ? 'Active' : 'Inactive'}
                              </span>
                            </td>
                            <td className="py-4">
                              <div className="flex gap-2">
                                <button
                                  onClick={() => toggleCouponStatus(coupon.id, coupon.is_active)}
                                  className="p-2 glass rounded hover:bg-muted"
                                  title={coupon.is_active ? 'Deactivate' : 'Activate'}
                                >
                                  {coupon.is_active ? <X size={16} /> : <Check size={16} />}
                                </button>
                                <button
                                  onClick={() => deleteCoupon(coupon.id)}
                                  className="p-2 glass rounded hover:bg-red-accent/20 text-red-accent"
                                  title="Delete"
                                >
                                  <Trash2 size={16} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                        {coupons.length === 0 && (
                          <tr>
                            <td colSpan={5} className="py-8 text-center text-muted-foreground">
                              No coupons found
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Messages Tab */}
              {activeTab === 'messages' && (
                <div>
                  <h2 className="text-xl font-bold mb-6">Customer Messages</h2>
                  <div className="space-y-4">
                    {messages.map((msg) => (
                      <div
                        key={msg.id}
                        className={`glass p-4 rounded-lg ${!msg.is_read ? 'border-l-4 border-red-accent' : ''}`}
                      >
                        <div className="flex items-start justify-between">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold">{msg.name}</span>
                              {!msg.is_read && (
                                <span className="text-xs bg-red-accent/20 text-red-accent px-2 py-0.5 rounded">New</span>
                              )}
                            </div>
                            <p className="text-sm text-muted-foreground">{msg.email} • {msg.phone}</p>
                            <p className="mt-2">{msg.message}</p>
                            <p className="text-xs text-muted-foreground mt-2">
                              {new Date(msg.created_at).toLocaleString()}
                            </p>
                          </div>
                          <button
                            onClick={() => markMessageRead(msg.id, msg.is_read)}
                            className="p-2 glass rounded-lg hover:bg-muted"
                            title={msg.is_read ? 'Mark as unread' : 'Mark as read'}
                          >
                            {msg.is_read ? <EyeOff size={16} /> : <Eye size={16} />}
                          </button>
                        </div>
                      </div>
                    ))}
                    {messages.length === 0 && (
                      <div className="text-center py-12 text-muted-foreground">
                        No messages yet
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Offers Tab */}
              {activeTab === 'offers' && (
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-xl font-bold">Promotional Offers</h2>
                    <button
                      onClick={() => setShowOfferForm(!showOfferForm)}
                      className="flex items-center gap-2 glass-btn-primary"
                    >
                      <Plus size={18} />
                      Add Offer
                    </button>
                  </div>

                  {showOfferForm && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      className="glass p-4 rounded-lg mb-6"
                    >
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <input
                          type="text"
                          placeholder="Offer Title *"
                          value={offerForm.title}
                          onChange={(e) => setOfferForm({ ...offerForm, title: e.target.value })}
                          className="glass px-4 py-2 rounded-lg"
                        />
                        <input
                          type="text"
                          placeholder="Description"
                          value={offerForm.description}
                          onChange={(e) => setOfferForm({ ...offerForm, description: e.target.value })}
                          className="glass px-4 py-2 rounded-lg"
                        />
                        <input
                          type="number"
                          placeholder="Discount % (optional)"
                          value={offerForm.discount_percent}
                          onChange={(e) => setOfferForm({ ...offerForm, discount_percent: e.target.value })}
                          className="glass px-4 py-2 rounded-lg"
                        />
                      </div>
                      <div className="flex gap-2 mt-4">
                        <button onClick={handleCreateOffer} className="glass-btn-primary">
                          Create Offer
                        </button>
                        <button
                          onClick={() => setShowOfferForm(false)}
                          className="glass px-4 py-2 rounded-lg hover:bg-muted"
                        >
                          Cancel
                        </button>
                      </div>
                    </motion.div>
                  )}

                  <div className="space-y-4">
                    {offers.map((offer) => (
                      <div key={offer.id} className="glass p-4 rounded-lg flex items-center justify-between">
                        <div>
                          <h3 className="font-bold">{offer.title}</h3>
                          {offer.description && <p className="text-muted-foreground text-sm">{offer.description}</p>}
                          {offer.discount_percent && (
                            <span className="text-xs bg-red-accent/20 text-red-accent px-2 py-0.5 rounded mt-2 inline-block">
                              {offer.discount_percent}% OFF
                            </span>
                          )}
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => toggleOfferStatus(offer.id, offer.is_active)}
                            className={`p-2 rounded-lg ${offer.is_active ? 'glass hover:bg-muted' : 'bg-green-500/20 text-green-500'
                              }`}
                          >
                            {offer.is_active ? <EyeOff size={16} /> : <Eye size={16} />}
                          </button>
                          <button
                            onClick={() => deleteOffer(offer.id)}
                            className="p-2 glass rounded-lg hover:bg-red-accent/20 text-red-accent"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                    ))}
                    {offers.length === 0 && (
                      <div className="text-center py-12 text-muted-foreground">
                        No offers yet
                      </div>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </motion.div>
      </div>
    </div>
  );
};

export default Admin;
