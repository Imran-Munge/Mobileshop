import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { AlertCircle, ArrowRight, Search, ShoppingBag, ShoppingCart, Menu, X, Plus, Minus, Trash2, ShieldCheck, Package, LayoutDashboard, LogOut, Pencil, Smartphone, Headphones, Cable, Watch, MessageCircle, CheckCircle2 } from 'lucide-react'
import { isSupabaseConfigured, supabase, WHATSAPP_NUMBER, ADMIN_EMAIL, toCanonicalStorageUrl, resolveProductImageUrl } from './lib/supabase'
import type { Category, Product } from './lib/supabase'

const demoCategories: Category[] = [
  { id: 'all', name: 'All products', slug: 'all' },
  { id: 'covers', name: 'Phone covers', slug: 'phone-covers' },
  { id: 'audio', name: 'Audio', slug: 'audio' },
  { id: 'charging', name: 'Chargers & cables', slug: 'charging' },
  { id: 'wearables', name: 'Wearables', slug: 'wearables' },
]
const demoProducts: Product[] = [
  { id: 'd1', name: 'Premium Magnetic Case', description: 'Slim protective case with a soft-touch finish and raised camera protection.', price: 399, image_url: 'https://images.unsplash.com/photo-1601593346740-925612772716?auto=format&fit=crop&w=900&q=85', category_id: 'covers', is_active: true, categories: { name: 'Phone covers' } },
  { id: 'd2', name: 'Wireless Earbuds', description: 'Compact everyday earbuds with a comfortable fit and charging case.', price: 1299, image_url: 'https://images.unsplash.com/photo-1606220945770-b5b6c2c55bf1?auto=format&fit=crop&w=900&q=85', category_id: 'audio', is_active: true, categories: { name: 'Audio' } },
  { id: 'd3', name: 'Fast Charging Adapter', description: 'Reliable fast charging adapter for your everyday devices.', price: 599, image_url: 'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=900&q=85', category_id: 'charging', is_active: true, categories: { name: 'Chargers & cables' } },
  { id: 'd4', name: 'Braided USB-C Cable', description: 'Durable braided cable for charging and data transfer.', price: 199, image_url: 'https://images.unsplash.com/photo-1615526675159-e248c3021d3f?auto=format&fit=crop&w=900&q=85', category_id: 'charging', is_active: true, categories: { name: 'Chargers & cables' } },
  { id: 'd5', name: 'Smart Watch Strap', description: 'Comfortable adjustable strap for a fresh everyday look.', price: 349, image_url: 'https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?auto=format&fit=crop&w=900&q=85', category_id: 'wearables', is_active: true, categories: { name: 'Wearables' } },
  { id: 'd6', name: 'Clear Shockproof Cover', description: 'Crystal-clear protection with reinforced corners.', price: 299, image_url: 'https://images.unsplash.com/photo-1541877944-ac82a091518a?auto=format&fit=crop&w=900&q=85', category_id: 'covers', is_active: true, categories: { name: 'Phone covers' } },
]
type CartLine = { product: Product; quantity: number }
const money = (n: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n)
const slugify = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')

export default function App() {
  const [products, setProducts] = useState<Product[]>(demoProducts)
  const [categories, setCategories] = useState<Category[]>(demoCategories)
  const [cart, setCart] = useState<CartLine[]>([])
  const [activeCategory, setActiveCategory] = useState('all')
  const [search, setSearch] = useState('')
  const [cartOpen, setCartOpen] = useState(false)
  const [mobileMenu, setMobileMenu] = useState(false)
  const [page, setPage] = useState<'shop' | 'admin'>(() => window.location.pathname === '/admin' ? 'admin' : 'shop')
  const navigatePage = (next: 'shop' | 'admin') => { window.history.pushState({}, '', next === 'admin' ? '/admin' : '/'); setPage(next) }
  useEffect(() => { const onPop = () => setPage(window.location.pathname === '/admin' ? 'admin' : 'shop'); window.addEventListener('popstate', onPop); return () => window.removeEventListener('popstate', onPop) }, [])
  const [session, setSession] = useState<any>(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState<{ text: string; tone?: 'error' } | null>(null)
  const [loginError, setLoginError] = useState('')
  const [loginEmail, setLoginEmail] = useState('')
  const [loginPassword, setLoginPassword] = useState('')
  const [adminTab, setAdminTab] = useState<'products' | 'categories'>('products')
  const [editing, setEditing] = useState<Product | null>(null)
  const [productForm, setProductForm] = useState({ name: '', description: '', price: '', category_id: '', image_url: '' })
  const [categoryName, setCategoryName] = useState('')
  const [saving, setSaving] = useState(false)
  const productFileRef = useRef<HTMLInputElement | null>(null)
  const signingInRef = useRef(false)
  const showNotice = (text: string, tone?: 'error') => setNotice({ text, tone })

  const verifyAdminAccess = async (user: { id: string; email?: string | null } | null | undefined) => {
    if (!supabase || !user || user.email?.toLowerCase() !== ADMIN_EMAIL.toLowerCase()) return false
    const { data, error } = await supabase.from('admin_users').select('user_id').eq('user_id', user.id).maybeSingle()
    return !error && Boolean(data)
  }

  const refreshCatalog = async () => {
    if (!supabase) return
    const [p, c] = await Promise.all([
      supabase.from('products').select('*, categories(name)').eq('is_active', true).order('created_at', { ascending: false }),
      supabase.from('categories').select('*').order('name'),
    ])
    if (p.error) showNotice(p.error.message, 'error')
    else if (p.data) setProducts(p.data as Product[])
    if (c.error) showNotice(c.error.message, 'error')
    else if (c.data) setCategories([{ id: 'all', name: 'All products', slug: 'all' }, ...(c.data as Category[])])
  }

  useEffect(() => {
    let active = true
    const init = async () => {
      if (!supabase) { setLoading(false); return }
      const { data: { session: current } } = await supabase.auth.getSession()
      if (!active) return
      setSession(current)
      setIsAdmin(await verifyAdminAccess(current?.user))
      await refreshCatalog()
      if (active) setLoading(false)
    }
    void init()
    if (!supabase) return
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, next) => {
      setSession(next)
      if (!next?.user) { setIsAdmin(false); return }
      if (!signingInRef.current && (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED')) {
        void verifyAdminAccess(next.user).then(allowed => {
          if (active) setIsAdmin(allowed)
        })
      }
    })
    return () => { active = false; subscription.unsubscribe() }
  }, [])

  useEffect(() => {
    if (!notice) return
    const t = window.setTimeout(() => setNotice(null), 3500)
    return () => window.clearTimeout(t)
  }, [notice])

  const visibleProducts = useMemo(() => products.filter(p => {
    const matchesCategory = activeCategory === 'all' || p.category_id === activeCategory
    const matchesSearch = (p.name + ' ' + p.description + ' ' + (p.categories?.name || '')).toLowerCase().includes(search.toLowerCase())
    return matchesCategory && matchesSearch
  }), [products, activeCategory, search])
  const totalItems = cart.reduce((sum, line) => sum + line.quantity, 0)
  const total = cart.reduce((sum, line) => sum + line.product.price * line.quantity, 0)

  const addToCart = (product: Product) => {
    setCart(prev => {
      const found = prev.find(line => line.product.id === product.id)
      return found ? prev.map(line => line.product.id === product.id ? { ...line, quantity: line.quantity + 1 } : line) : [...prev, { product, quantity: 1 }]
    })
    showNotice('Added to your cart')
  }
  const changeQuantity = (id: string, delta: number) => setCart(prev => prev.map(line => line.product.id === id ? { ...line, quantity: line.quantity + delta } : line).filter(line => line.quantity > 0))
  const checkout = () => {
    if (!cart.length) return
    if (!/^\d{10,15}$/.test(WHATSAPP_NUMBER)) { showNotice('Set the shop WhatsApp number in environment settings first.', 'error'); return }
    const lines = cart.map(({ product, quantity }) => `• ${product.name} × ${quantity} — ${money(product.price * quantity)}`).join('\n')
    const message = `Hello Mahadev Mobile Accessories! I'd like to place an order:\n\n${lines}\n\nTotal: ${money(total)}\n\nPlease confirm availability and delivery/pickup details.`
    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer')
  }

  const signIn = async (e: FormEvent) => {
    e.preventDefault()
    setLoginError('')
    if (!supabase) {
      const msg = 'Connect Supabase first using .env.local.'
      setLoginError(msg); showNotice(msg, 'error'); return
    }
    if (loginEmail.trim().toLowerCase() !== ADMIN_EMAIL.toLowerCase()) {
      const msg = 'This email is not authorized for the admin panel.'
      setLoginError(msg); showNotice(msg, 'error'); return
    }
    setSaving(true)
    signingInRef.current = true
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email: ADMIN_EMAIL, password: loginPassword })
      if (error || !data.user) {
        const msg = error?.message || 'Login failed.'
        setLoginError(msg); showNotice(msg, 'error'); return
      }
      const { data: allowed, error: checkError } = await supabase.from('admin_users').select('user_id').eq('user_id', data.user.id).maybeSingle()
      if (checkError || !allowed) {
        await supabase.auth.signOut()
        const msg = checkError ? `Admin check failed: ${checkError.message}` : 'This account is not authorized as a shop admin.'
        setLoginError(msg); showNotice(msg, 'error')
      } else {
        setSession(data.session); setIsAdmin(true); setLoginPassword(''); setLoginError('')
        showNotice('Welcome to your admin dashboard.')
        await refreshCatalog()
      }
    } finally {
      signingInRef.current = false
      setSaving(false)
    }
  }
  const signOut = async () => { await supabase?.auth.signOut(); setSession(null); setIsAdmin(false); setLoginError(''); navigatePage('shop') }

  const resetProductForm = () => {
    setEditing(null)
    setProductForm({ name: '', description: '', price: '', category_id: '', image_url: '' })
    if (productFileRef.current) productFileRef.current.value = ''
  }

  const saveProduct = async (e: FormEvent) => {
    e.preventDefault()
    if (!supabase || !isAdmin) return
    const parsedPrice = Number(productForm.price)
    if (!productForm.name.trim() || !Number.isFinite(parsedPrice) || parsedPrice < 0) {
      showNotice('Enter a valid product name and price.', 'error'); return
    }
    const file = productFileRef.current?.files?.[0]
    if (file && file.size > 4 * 1024 * 1024) {
      showNotice('Image must be 4 MB or smaller.', 'error'); return
    }
    setSaving(true)
    try {
      let imageUrl = productForm.image_url.trim() || null
      if (file) {
        const safeName = `${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, '-')}`
        const { error: uploadError } = await supabase.storage.from('product-images').upload(safeName, file, { upsert: false, contentType: file.type })
        if (uploadError) { showNotice(uploadError.message, 'error'); return }
        imageUrl = toCanonicalStorageUrl(supabase.storage.from('product-images').getPublicUrl(safeName).data.publicUrl)
      }
      const payload = { name: productForm.name.trim(), description: productForm.description.trim(), price: parsedPrice, category_id: productForm.category_id || null, image_url: imageUrl, is_active: true }
      const result = editing
        ? await supabase.from('products').update(payload).eq('id', editing.id).select('id').maybeSingle()
        : await supabase.from('products').insert(payload).select('id').single()
      if (result.error || !result.data) showNotice(result.error?.message || 'Unable to save product.', 'error')
      else {
        showNotice(editing ? 'Product updated.' : 'Product added.')
        resetProductForm()
        await refreshCatalog()
      }
    } finally {
      setSaving(false)
    }
  }
  const editProduct = (p: Product) => {
    setEditing(p); setProductForm({ name: p.name, description: p.description, price: String(p.price), category_id: p.category_id || '', image_url: p.image_url || '' })
    if (productFileRef.current) productFileRef.current.value = ''
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const deleteProduct = async (p: Product) => {
    if (!supabase || !isAdmin || !window.confirm(`Delete ${p.name}?`)) return
    const { error } = await supabase.from('products').delete().eq('id', p.id)
    if (error) showNotice(error.message, 'error'); else { showNotice('Product deleted.'); await refreshCatalog() }
  }
  const addCategory = async (e: FormEvent) => {
    e.preventDefault()
    if (!supabase || !isAdmin || !categoryName.trim()) return
    const slug = slugify(categoryName)
    if (!slug) { showNotice('Enter a valid category name.', 'error'); return }
    setSaving(true)
    try {
      const { error } = await supabase.from('categories').insert({ name: categoryName.trim(), slug })
      if (error) showNotice(error.message, 'error')
      else { setCategoryName(''); showNotice('Category added.'); await refreshCatalog() }
    } finally {
      setSaving(false)
    }
  }
  const deleteCategory = async (id: string) => {
    if (!supabase || !isAdmin || !window.confirm('Delete this category? Products will remain uncategorized.')) return
    const { error } = await supabase.from('categories').delete().eq('id', id)
    if (error) showNotice(error.message, 'error')
    else {
      if (activeCategory === id) setActiveCategory('all')
      setProductForm(prev => prev.category_id === id ? { ...prev, category_id: '' } : prev)
      showNotice('Category deleted.')
      await refreshCatalog()
    }
  }

  const toast = notice && <div className={notice.tone === 'error' ? 'toast toast-error' : 'toast'} role="status">{notice.tone === 'error' ? <AlertCircle size={17}/> : <CheckCircle2 size={17}/>}{notice.text}</div>

  if (page === 'admin') return <main className="admin-shell">
    <header className="admin-top"><button className="brand" onClick={() => navigatePage('shop')}><span className="brand-mark">M</span><span>Mahadev<span className="brand-light"> Admin</span></span></button><button className="text-button" onClick={() => navigatePage('shop')}>Back to store <ArrowRight size={16}/></button></header>
    {!isAdmin ? <section className="login-wrap"><div className="login-card"><div className="login-icon"><ShieldCheck size={25}/></div><p className="eyebrow">RESTRICTED ACCESS</p><h1>Admin sign in</h1><p className="muted">Sign in with the administrator account created in Supabase.</p>
      {!isSupabaseConfigured && <div className="notice warning">Supabase is not configured. Add your project URL and public key to .env.local.</div>}
      {loginError && <div className="notice warning" role="alert">{loginError}</div>}
      <form onSubmit={signIn} className="form-stack"><label>Email address<input type="email" value={loginEmail} onChange={e => { setLoginEmail(e.target.value); setLoginError('') }} required placeholder={ADMIN_EMAIL}/></label><label>Password<input type="password" value={loginPassword} onChange={e => { setLoginPassword(e.target.value); setLoginError('') }} required placeholder="Your password"/></label><button className="primary-btn full" disabled={saving || !isSupabaseConfigured}>{saving ? 'Signing in…' : 'Sign in securely'} <ArrowRight size={17}/></button></form>
      <p className="tiny muted center">Admin accounts are created and authorized manually in Supabase. There is no public sign-up.</p></div></section> : <section className="dashboard">
      <div className="dashboard-heading"><div><p className="eyebrow">SHOP CONTROL CENTER</p><h1>Dashboard</h1><p className="muted">Manage your products and categories.</p></div><button className="outline-btn" onClick={signOut}><LogOut size={16}/> Sign out</button></div>
      <div className="stats-grid"><div className="stat-card"><Package/><span>Active products</span><strong>{products.length}</strong></div><div className="stat-card"><LayoutDashboard/><span>Categories</span><strong>{categories.length - 1}</strong></div><div className="stat-card"><ShoppingBag/><span>Cart orders</span><strong>WhatsApp</strong></div></div>
      <div className="admin-tabs"><button className={adminTab === 'products' ? 'selected' : ''} onClick={() => setAdminTab('products')}>Products</button><button className={adminTab === 'categories' ? 'selected' : ''} onClick={() => setAdminTab('categories')}>Categories</button></div>
      {adminTab === 'products' ? <div className="admin-grid"><form className="panel form-stack" onSubmit={saveProduct}><div className="panel-title"><h2>{editing ? 'Edit product' : 'Add a product'}</h2>{editing && <button type="button" className="text-button" onClick={resetProductForm}>Cancel</button>}</div>
        <label>Product name<input required value={productForm.name} onChange={e => setProductForm({ ...productForm, name: e.target.value })} placeholder="e.g. 25W Fast Charger"/></label>
        <label>Price (₹)<input required type="number" min="0" step="1" value={productForm.price} onChange={e => setProductForm({ ...productForm, price: e.target.value })} placeholder="499"/></label>
        <label>Category<select value={productForm.category_id} onChange={e => setProductForm({ ...productForm, category_id: e.target.value })}><option value="">Choose category</option>{categories.filter(c => c.id !== 'all').map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        <label>Description<textarea rows={4} value={productForm.description} onChange={e => setProductForm({ ...productForm, description: e.target.value })} placeholder="Product details, compatibility, features…"/></label>
        <label>Product image<input id="product-image" ref={productFileRef} type="file" accept="image/png,image/jpeg,image/webp,image/avif"/></label>
        <label>Or image URL<input value={productForm.image_url} onChange={e => setProductForm({ ...productForm, image_url: e.target.value })} placeholder="https://…"/></label>
        <button className="primary-btn full" disabled={saving}>{saving ? 'Saving…' : editing ? 'Save changes' : 'Add product'} <Plus size={17}/></button>
      </form><div className="panel"><div className="panel-title"><h2>Your products</h2><span className="count-pill">{products.length}</span></div><div className="admin-product-list">{products.map(p => <div className="admin-product" key={p.id}><img src={resolveProductImageUrl(p.image_url) || 'https://placehold.co/100x100?text=Product'} alt=""/><div className="admin-product-info"><strong>{p.name}</strong><span>{money(p.price)} · {p.categories?.name || 'Uncategorized'}</span></div><button className="icon-btn" aria-label="Edit product" onClick={() => editProduct(p)}><Pencil size={16}/></button><button className="icon-btn danger" aria-label="Delete product" onClick={() => deleteProduct(p)}><Trash2 size={16}/></button></div>)}</div></div></div>
      : <div className="panel category-panel"><h2>Manage categories</h2><form className="category-add" onSubmit={addCategory}><input value={categoryName} onChange={e => setCategoryName(e.target.value)} placeholder="New category name" required/><button className="primary-btn" disabled={saving}><Plus size={16}/> Add</button></form><div className="category-admin-list">{categories.filter(c => c.id !== 'all').map(c => <div key={c.id}><span>{c.name}</span><button className="icon-btn danger" onClick={() => deleteCategory(c.id)} aria-label={`Delete ${c.name}`}><Trash2 size={16}/></button></div>)}</div></div>}
    </section>}
    {toast}
  </main>

  return <div className="site-shell">
    <div className="announcement"><span>⚡ Accessories that match your everyday</span><span className="announcement-right">Quality picks. Great prices. Easy WhatsApp ordering.</span></div>
    <header className="site-header"><a className="brand" href="#" onClick={() => { navigatePage('shop'); window.scrollTo({ top: 0, behavior: 'smooth' }) }}><span className="brand-mark">M</span><span>Mahadev<span className="brand-light"> Mobile Accessories</span></span></a>
      <nav className={mobileMenu ? 'nav-links open' : 'nav-links'}><a href="#home" onClick={() => setMobileMenu(false)}>Home</a><a href="#categories" onClick={() => setMobileMenu(false)}>Categories</a><a href="#products" onClick={() => setMobileMenu(false)}>Shop</a><button className="nav-admin" onClick={() => { navigatePage('admin'); setMobileMenu(false) }}>Admin <ShieldCheck size={14}/></button></nav>
      <div className="header-actions"><button className="cart-button" onClick={() => setCartOpen(true)} aria-label={`Open cart, ${totalItems} items`}><ShoppingCart size={19}/><span>Cart</span><b>{totalItems}</b></button><button className="menu-toggle" onClick={() => setMobileMenu(!mobileMenu)} aria-label="Toggle menu" aria-expanded={mobileMenu}>{mobileMenu ? <X/> : <Menu/>}</button></div>
    </header>
    <main>
      <section className="hero hero-video" id="home">
        <video className="hero-background-video" autoPlay muted loop playsInline preload="metadata" aria-hidden="true">
          <source src="/hero-background.mp4" type="video/mp4" />
        </video>
        <div className="hero-video-shade"/>
        <div className="hero-content">
          <span className="hero-kicker"><i className="fa-solid fa-bolt"/> MAHADEV MOBILE ACCESSORIES</span>
          <h1>Upgrade your<br/><span>everyday tech.</span></h1>
          <p>From stylish phone covers to power-packed essentials, find the little things that make a big difference.</p>
          <div className="hero-actions">
            <a className="primary-btn" href="#products">Explore collection <i className="fa-solid fa-arrow-right"/></a>
            <a className="hero-watch-link" href="#categories"><i className="fa-solid fa-grip"/> Browse categories</a>
          </div>
          <div className="hero-highlights">
            <span><i className="fa-solid fa-check"/> Everyday essentials</span>
            <span><i className="fa-brands fa-whatsapp"/> Easy WhatsApp ordering</span>
          </div>
        </div>
        <div className="hero-video-caption"><span className="hero-live-dot"/> TAKE A LOOK INSIDE OUR STORE <span className="hero-caption-line"/></div>
        <div className="hero-scroll-cue"><i className="fa-solid fa-arrow-down"/></div>
      </section>
      <section className="benefits"><div><span className="benefit-icon"><Package/></span><div><strong>Handpicked essentials</strong><small>Useful tech for every day</small></div></div><div><span className="benefit-icon"><ShieldCheck/></span><div><strong>Shop with confidence</strong><small>Ask us before you order</small></div></div><div><span className="benefit-icon"><MessageCircle/></span><div><strong>Easy WhatsApp orders</strong><small>Quick and personal support</small></div></div></section>
      <section className="category-section section-wrap" id="categories"><div className="section-heading"><div><p className="eyebrow">FIND YOUR FIT</p><h2>Shop by category<span>.</span></h2></div><a href="#products" className="view-all">View all products <ArrowRight size={16}/></a></div><div className="category-grid">{categories.filter(c => c.id !== 'all').map((c, i) => { const icons = [<Smartphone/>, <Headphones/>, <Cable/>, <Watch/>]; return <button key={c.id} className={activeCategory === c.id ? 'category-card active' : 'category-card'} aria-pressed={activeCategory === c.id} onClick={() => { setActiveCategory(c.id); document.getElementById('products')?.scrollIntoView({ behavior: 'smooth' }) }}><span className="category-icon">{icons[i % icons.length]}</span><strong>{c.name}</strong><span className="category-arrow"><ArrowRight size={16}/></span></button> })}</div></section>
      <section className="products-section section-wrap" id="products"><div className="section-heading products-heading"><div><p className="eyebrow">THE GOOD STUFF</p><h2>Popular picks<span>.</span></h2><p className="muted">A little something to make your everyday better.</p></div><div className="product-tools"><label className="search-box"><Search size={17}/><input type="search" aria-label="Search accessories" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search accessories…"/></label></div></div><div className="filter-row"><button className={activeCategory === 'all' ? 'filter-chip active' : 'filter-chip'} onClick={() => setActiveCategory('all')} aria-pressed={activeCategory === 'all'}>All products</button>{categories.filter(c => c.id !== 'all').map(c => <button key={c.id} className={activeCategory === c.id ? 'filter-chip active' : 'filter-chip'} onClick={() => setActiveCategory(c.id)} aria-pressed={activeCategory === c.id}>{c.name}</button>)}</div>
        {loading ? <div className="empty-state">Loading the collection…</div> : visibleProducts.length ? <div className="product-grid">{visibleProducts.map((p, i) => <article className="product-card" key={p.id}><div className="product-image-wrap"><img src={resolveProductImageUrl(p.image_url) || 'https://placehold.co/600x600?text=Mahadev'} alt={p.name} loading="lazy"/><span className="product-number">0{i + 1}</span><button className="quick-add" onClick={() => addToCart(p)} aria-label={`Add ${p.name} to cart`}><Plus size={19}/></button></div><div className="product-details"><span className="product-category">{p.categories?.name || categories.find(c => c.id === p.category_id)?.name || 'Accessory'}</span><h3>{p.name}</h3><p>{p.description}</p><div className="product-bottom"><strong>{money(p.price)}</strong><button onClick={() => addToCart(p)}>Add to cart <Plus size={15}/></button></div></div></article>)}</div> : <div className="empty-state"><ShoppingBag size={28}/><strong>No products found</strong><span>Try another search or category.</span><button className="text-button" onClick={() => { setSearch(''); setActiveCategory('all') }}>Clear filters</button></div>}
      </section>
      <section className="cta-strip"><div><p className="eyebrow">NEED A LITTLE HELP?</p><h2>Not sure what fits your phone?</h2><p>Message us on WhatsApp. We'll help you find the right accessory.</p></div><a className="whatsapp-btn" href={/^\d{10,15}$/.test(WHATSAPP_NUMBER) ? `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent('Hi Mahadev Mobile Accessories! I need help choosing an accessory.')}` : '#'} target="_blank" rel="noreferrer"><MessageCircle size={19}/> Chat with us <ArrowRight size={17}/></a></section>
    </main>
    <footer className="footer"><a className="brand" href="#home"><span className="brand-mark">M</span><span>Mahadev<span className="brand-light"> Mobile Accessories</span></span></a><span>Accessories for your everyday.</span><span>© {new Date().getFullYear()} Mahadev Mobile Accessories</span></footer>
    {cartOpen && <div className="drawer-backdrop" onClick={() => setCartOpen(false)}><aside className="cart-drawer" onClick={e => e.stopPropagation()}><div className="drawer-heading"><div><p className="eyebrow">YOUR PICKS</p><h2>Your cart <span>({totalItems})</span></h2></div><button className="icon-btn" onClick={() => setCartOpen(false)} aria-label="Close cart"><X/></button></div>{cart.length ? <><div className="cart-lines">{cart.map(line => <div className="cart-line" key={line.product.id}><img src={resolveProductImageUrl(line.product.image_url) || 'https://placehold.co/100x100'} alt=""/><div className="cart-line-info"><strong>{line.product.name}</strong><span>{money(line.product.price)}</span><div className="quantity-control"><button onClick={() => changeQuantity(line.product.id, -1)} aria-label="Decrease quantity"><Minus size={13}/></button><b>{line.quantity}</b><button onClick={() => changeQuantity(line.product.id, 1)} aria-label="Increase quantity"><Plus size={13}/></button></div></div><button className="remove-line" onClick={() => setCart(prev => prev.filter(x => x.product.id !== line.product.id))} aria-label="Remove item"><Trash2 size={16}/></button></div>)}</div><div className="cart-summary"><div><span>Subtotal</span><strong>{money(total)}</strong></div><small>Delivery or pickup details will be confirmed on WhatsApp.</small><button className="primary-btn full" onClick={checkout}>Continue on WhatsApp <MessageCircle size={18}/></button><p className="tiny muted center">Your message opens in WhatsApp. Review and send it to place your enquiry.</p></div></> : <div className="empty-cart"><ShoppingCart size={38}/><h3>Your cart is taking a break</h3><p>Add something you like and it'll show up here.</p><button className="primary-btn" onClick={() => { setCartOpen(false); document.getElementById('products')?.scrollIntoView({ behavior: 'smooth' }) }}>Explore products <ArrowRight size={16}/></button></div>}</aside></div>}
    {toast}
  </div>
}