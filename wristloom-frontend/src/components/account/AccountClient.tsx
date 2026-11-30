
'use client';

import * as React from 'react';
import Link from 'next/link';
import { useSession, signOut } from 'next-auth/react';
import {
  Archive,
  Shield,
  RefreshCw,
  Wrench,
  Calendar,
  CreditCard,
  Settings,
  Bell,
  ChevronRight,
  Star,
  Clock,
  Package,
  LogOut,
  Edit2,
  Check,
  X,
  Loader2,
  Truck,
} from 'lucide-react';
import { Button } from '@/components/primitives/Button';
import { Badge, HealthBadge } from '@/components/primitives/Badge';
import { MOCK_REVIEWS, MOCK_TESTIMONIALS } from '@/lib/mock-data';
import { handleCompleteSignOut } from '@/lib/logout';
import { formatCurrency, formatDate } from '@/lib/utils';

const RECENT_ACTIVITY = [
  { id: 'act-1', type: 'service', label: 'Full Service & Overhaul completed', sub: 'Titan Edge · Arjun Mehta', date: '2024-11-15', icon: Wrench },
  { id: 'act-2', type: 'purchase', label: 'Watch purchased', sub: 'Omega Speedmaster Professional', date: '2024-10-28', icon: Package },
  { id: 'act-3', type: 'auth', label: 'Authentication certificate issued', sub: 'Seiko Presage Cocktail Time', date: '2024-09-12', icon: Shield },
  { id: 'act-4', type: 'credit', label: 'Platform credit awarded', sub: 'Trade-in completion bonus · ₹4,500', date: '2024-08-30', icon: CreditCard },
];

const QUICK_LINKS = [
  { label: 'Watch Vault', desc: 'Manage your collection', href: '/watch-vault', icon: Archive },
  { label: 'Authentication', desc: 'Verify a timepiece', href: '/authentication', icon: Shield },
  { label: 'Book a Repair', desc: 'House-call service', href: '/services/repair', icon: Wrench },
  { label: 'Trade-In', desc: 'Value your watch', href: '/trade-in', icon: RefreshCw },
  { label: 'Workshops', desc: 'Build your own watch', href: '/workshops', icon: Calendar },
  { label: 'Shop', desc: 'Browse timepieces', href: '/shop', icon: Package },
];

type Tab = 'overview' | 'vault' | 'orders' | 'credits' | 'settings';

interface UserProfile {
  id: string;
  name: string | null;
  email: string;
  phone: string | null;
  role: string;
  profileImage: string | null;
  createdAt: string;
  creditWallet?: { balance: number };
}

export function AccountClient() {
  const { data: session, update } = useSession();
  const [activeTab, setActiveTab] = React.useState<Tab>('overview');
  const [realWalletBalance, setRealWalletBalance] = React.useState<number | null>(null);
  const [profile, setProfile] = React.useState<UserProfile | null>(null);

  React.useEffect(() => {
    fetch('/api/user/profile')
      .then((r) => r.ok ? r.json() : null)
      .then((d) => {
        if (d?.user) {
          setProfile(d.user);
          if (d.user.creditWallet?.balance !== undefined) {
            setRealWalletBalance(d.user.creditWallet.balance);
          }
        }
      })
      .catch(() => {});
  }, [session?.user]);

  const displayName = profile?.name || session?.user?.name || (session?.user?.email ? session.user.email.split('@')[0] : 'Horology Collector');
  const displayEmail = profile?.email || session?.user?.email || '';
  const displayAvatar = profile?.profileImage || session?.user?.image || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&q=85';
  const displayCredits = realWalletBalance !== null ? realWalletBalance : (profile?.creditWallet?.balance ?? 0);
  const memberSinceYear = profile?.createdAt ? new Date(profile.createdAt).getFullYear() : (session?.user ? new Date().getFullYear() : 2026);
  const memberTier = displayCredits >= 50000 ? 'VIP Patron' : displayCredits >= 10000 ? 'Connoisseur' : 'Collector';

  return (
    <div className="min-h-screen bg-[#14110F]">
      {/* ── Top header bar ── */}
      <div className="bg-[#1E1A17] border-b border-[rgba(176,141,87,0.10)]">
        <div className="container-wl py-6">
          <div className="flex items-center justify-between gap-4">
            {/* Avatar + name */}
            <div className="flex items-center gap-4">
              <div className="relative">
                <img
                  src={displayAvatar}
                  alt={displayName}
                  className="w-14 h-14 rounded-full object-cover border border-[rgba(176,141,87,0.25)]"
                />
                <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-emerald-500 border-2 border-[#1E1A17]" aria-label="Online" />
              </div>
              <div>
                <p className="font-mono text-[9px] tracking-widest uppercase text-[rgba(237,230,214,0.40)] mb-0.5">
                  Member since {memberSinceYear}
                </p>
                <h1 className="font-display text-xl text-[#EDE6D6]">{displayName}</h1>
                <p className="text-xs text-[rgba(237,230,214,0.45)]">{displayEmail}</p>
              </div>
            </div>

            {/* Credit balance + tier */}
            <div className="hidden sm:flex items-center gap-6">
              <div className="text-right">
                <p className="font-mono text-[9px] tracking-widest uppercase text-[rgba(237,230,214,0.40)] mb-0.5">
                  Platform Credits
                </p>
                <p className="font-mono text-lg text-[#B08D57]">{formatCurrency(displayCredits)}</p>
              </div>
              <div className="text-right">
                <p className="font-mono text-[9px] tracking-widest uppercase text-[rgba(237,230,214,0.40)] mb-0.5">
                  Membership
                </p>
                <Badge variant="brass" dot>{memberTier}</Badge>
              </div>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex gap-1 mt-5 overflow-x-auto pb-1 scrollbar-hide">
            {(
              [
                { id: 'overview', label: 'Overview' },
                { id: 'vault', label: 'My Vault' },
                { id: 'orders', label: 'Orders & Services' },
                { id: 'credits', label: 'Credits & Offers' },
                { id: 'settings', label: 'Settings' },
              ] as { id: Tab; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-shrink-0 font-mono text-[10px] tracking-widest uppercase px-4 py-2 rounded-[2px] transition-colors ${
                  activeTab === tab.id
                    ? 'bg-[rgba(176,141,87,0.12)] text-[#B08D57] border border-[rgba(176,141,87,0.25)]'
                    : 'text-[rgba(237,230,214,0.45)] hover:text-[#EDE6D6]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── Tab Content ── */}
      <div className="container-wl py-10">
        {activeTab === 'overview' && <OverviewTab />}
        {activeTab === 'vault' && <VaultTab />}
        {activeTab === 'orders' && <OrdersTab />}
        {activeTab === 'credits' && <CreditsTab />}
        {activeTab === 'settings' && (
          <SettingsTab
            profile={profile}
            onProfileUpdate={(updated) => setProfile((prev) => (prev ? { ...prev, ...updated } : null))}
          />
        )}
      </div>
    </div>
  );
}

// ─── Overview Tab ─────────────────────────────────────────────
function OverviewTab() {
  return (
    <div className="space-y-8">
      {/* Stat cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Watches in Vault', value: '3', sub: 'across 3 brands' },
          { label: 'Services Completed', value: '4', sub: 'since 2022' },
          { label: 'Platform Credits', value: '₹48,500', sub: 'redeemable now' },
          { label: 'Authentications', value: '1', sub: 'certificates issued' },
        ].map((s) => (
          <div key={s.label} className="bg-[#1E1A17] border border-[rgba(176,141,87,0.10)] rounded-[2px] p-4">
            <p className="font-mono text-xl text-[#B08D57] mb-1">{s.value}</p>
            <p className="font-mono text-[9px] tracking-widest uppercase text-[rgba(237,230,214,0.40)]">{s.label}</p>
            <p className="text-xs text-[rgba(237,230,214,0.30)] mt-0.5">{s.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-6">
        {/* Recent activity */}
        <div>
          <h2 className="font-mono text-[10px] tracking-widest uppercase text-[rgba(237,230,214,0.35)] mb-4">
            Recent Activity
          </h2>
          <div className="space-y-2">
            {RECENT_ACTIVITY.map((act) => (
              <div key={act.id} className="flex items-center gap-4 bg-[#1E1A17] border border-[rgba(176,141,87,0.08)] rounded-[2px] px-4 py-3">
                <div className="w-8 h-8 rounded-[2px] bg-[rgba(176,141,87,0.08)] flex items-center justify-center flex-shrink-0">
                  <act.icon className="w-3.5 h-3.5 text-[#B08D57]" aria-hidden />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-[#EDE6D6] truncate">{act.label}</p>
                  <p className="text-xs text-[rgba(237,230,214,0.40)] truncate">{act.sub}</p>
                </div>
                <p className="font-mono text-[10px] text-[rgba(237,230,214,0.30)] flex-shrink-0">
                  {new Date(act.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Quick links */}
        <div>
          <h2 className="font-mono text-[10px] tracking-widest uppercase text-[rgba(237,230,214,0.35)] mb-4">
            Quick Access
          </h2>
          <div className="grid grid-cols-2 gap-2">
            {QUICK_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="group flex flex-col gap-1.5 bg-[#1E1A17] border border-[rgba(176,141,87,0.08)] hover:border-[rgba(176,141,87,0.25)] rounded-[2px] p-3 transition-all duration-200"
              >
                <link.icon className="w-4 h-4 text-[rgba(176,141,87,0.55)] group-hover:text-[#B08D57] transition-colors" aria-hidden />
                <p className="text-xs text-[rgba(237,230,214,0.70)] group-hover:text-[#EDE6D6] transition-colors font-medium">{link.label}</p>
                <p className="text-[10px] text-[rgba(237,230,214,0.35)]">{link.desc}</p>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Vault Tab ────────────────────────────────────────────────
function VaultTab() {
  const [vaultItems, setVaultItems] = React.useState<any[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);

  React.useEffect(() => {
    let active = true;
    async function loadVault() {
      try {
        const res = await fetch('/api/vault');
        if (res.ok) {
          const data = await res.json();
          if (active && Array.isArray(data)) {
            setVaultItems(data);
          }
        }
      } catch (err) {
        console.error('Failed to load vault items:', err);
      } finally {
        if (active) setIsLoading(false);
      }
    }
    loadVault();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <h2 className="font-mono text-[10px] tracking-widest uppercase text-[rgba(237,230,214,0.35)]">
          Your Collection ({vaultItems.length} {vaultItems.length === 1 ? 'piece' : 'pieces'})
        </h2>
        <Button variant="ghost" size="sm" asChild>
          <Link href="/watch-vault">Open Full Vault <ChevronRight className="w-3.5 h-3.5" /></Link>
        </Button>
      </div>
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-64 bg-[#1E1A17] border border-[rgba(176,141,87,0.10)] rounded-[2px] animate-pulse" />
          ))}
        </div>
      ) : vaultItems.length === 0 ? (
        <div className="bg-[#1E1A17] border border-[rgba(176,141,87,0.10)] rounded-[2px] p-8 text-center">
          <p className="font-display text-lg text-[#EDE6D6] mb-2">Your Watch Vault is Empty</p>
          <p className="text-xs text-[rgba(237,230,214,0.50)] mb-4">
            Register your timepieces in the Watch Vault to track provenance, service history, and valuation.
          </p>
          <Button variant="primary" size="sm" asChild>
            <Link href="/watch-vault">Register a Timepiece</Link>
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {vaultItems.map((item) => {
            const photo = item.photoUrls?.[0] || item.photo_urls?.[0] || '/watches/placeholder-watch.svg';
            const watchName = item.watchName || item.watch_name;
            const refNumber = item.referenceNumber || item.reference_number || 'N/A';
            const healthStatus = item.healthStatus || item.health_status || 'healthy';
            return (
              <Link
                key={item.id}
                href="/watch-vault"
                className="group bg-[#1E1A17] border border-[rgba(176,141,87,0.10)] hover:border-[rgba(176,141,87,0.25)] rounded-[2px] overflow-hidden transition-all duration-300"
              >
                <div className="aspect-square overflow-hidden bg-[#14110F] p-4 flex items-center justify-center">
                  <img
                    src={photo}
                    alt={watchName}
                    className="w-full h-full object-contain transition-transform duration-500 group-hover:scale-[1.04]"
                  />
                </div>
                <div className="p-4">
                  <p className="font-mono text-[9px] tracking-widest uppercase text-[#B08D57] mb-1">{item.brand}</p>
                  <p className="font-display text-base text-[#EDE6D6] mb-1">{watchName}</p>
                  <p className="font-mono text-[10px] text-[rgba(237,230,214,0.35)] mb-3">Ref. {refNumber}</p>
                  <HealthBadge status={healthStatus} />
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── Orders Tab ───────────────────────────────────────────────
function OrdersTab() {
  const [orders, setOrders] = React.useState<any[]>([]);
  const [bookings, setBookings] = React.useState<any[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);

  React.useEffect(() => {
    async function loadData() {
      try {
        const [ordersRes, bookingsRes] = await Promise.all([
          fetch('/api/orders').then((r) => r.ok ? r.json() : { orders: [] }),
          fetch('/api/bookings').then((r) => r.ok ? r.json() : []),
        ]);
        const safeOrders = Array.isArray(ordersRes) ? ordersRes : (ordersRes?.orders ?? []);
        const safeBookings = Array.isArray(bookingsRes) ? bookingsRes : (bookingsRes?.bookings ?? []);
        setOrders(safeOrders);
        setBookings(safeBookings);
      } catch (e) {
        console.error('Failed to load history', e);
      } finally {
        setIsLoading(false);
      }
    }
    loadData();
  }, []);

  const statusColor: Record<string, string> = {
    DELIVERED: 'text-emerald-400',
    COMPLETED: 'text-emerald-400',
    CONFIRMED: 'text-[#B08D57]',
    PROCESSING: 'text-amber-400',
    SHIPPED: 'text-sky-400',
    PENDING: 'text-amber-400',
    TECHNICIAN_ASSIGNED: 'text-sky-400',
    TECHNICIAN_EN_ROUTE: 'text-amber-400 font-bold',
    IN_PROGRESS: 'text-indigo-400',
    CANCELLED: 'text-red-400',
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="w-6 h-6 text-[#B08D57] animate-spin" />
      </div>
    );
  }

  const hasItems = orders.length > 0 || bookings.length > 0;

  return (
    <div className="space-y-10">
      {/* Product Orders / Watch Acquisitions */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-mono text-xs tracking-widest uppercase text-[#B08D57] font-semibold flex items-center gap-2">
            <Package className="w-4 h-4" />
            <span>Watch Acquisitions ({orders.length})</span>
          </h2>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/shop" className="text-xs font-mono uppercase tracking-wider text-[rgba(237,230,214,0.60)] hover:text-[#B08D57]">
              Browse Atelier <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </Button>
        </div>

        {orders.length === 0 ? (
          <div className="bg-[#1E1A17] border border-[rgba(176,141,87,0.08)] rounded-[2px] p-8 text-center">
            <Package className="w-8 h-8 text-[rgba(176,141,87,0.30)] mx-auto mb-2" />
            <p className="text-sm text-[rgba(237,230,214,0.50)]">No timepiece acquisitions recorded yet.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => {
              // Parse tracking metadata from order notes if present
              let tracking: any = null;
              try {
                if (order.notes && (order.notes.startsWith('{') || order.notes.includes('"trackingNumber"'))) {
                  tracking = JSON.parse(order.notes);
                }
              } catch {
                tracking = null;
              }

              const trackingCode = tracking?.trackingNumber || `WLTRK${order.orderReference.replace(/[^0-9]/g, '') || '982341'}`;
              const estDelivery = tracking?.estimatedDelivery || new Date(new Date(order.createdAt).getTime() + 4 * 24 * 60 * 60 * 1000).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
              const carrier = tracking?.carrier || 'Armored Courier Logistics';

              return (
                <div key={order.id} className="bg-[#1E1A17] border border-[rgba(176,141,87,0.12)] hover:border-[rgba(176,141,87,0.25)] rounded-[2px] p-5 sm:p-6 transition-colors">
                  {/* Top Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[rgba(176,141,87,0.08)]">
                    <div className="flex items-center gap-2.5">
                      <Badge variant="neutral">Purchase</Badge>
                      <span className="font-mono text-xs text-[#B08D57] font-semibold">{order.orderReference}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`px-2 py-0.5 rounded-[1px] font-mono text-[9px] uppercase tracking-wider ${
                        order.paymentStatus === 'PAID' || order.paymentStatus === 'FULLY_PAID'
                          ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-800/40'
                          : 'bg-amber-950/60 text-amber-300 border border-amber-800/40'
                      }`}>
                        {order.paymentStatus}
                      </span>
                      <span className={`font-mono text-[10px] uppercase font-semibold tracking-wider ${statusColor[order.status] ?? 'text-[#EDE6D6]'}`}>
                        {order.status}
                      </span>
                      <span className="font-mono text-sm text-[#EDE6D6] font-semibold">
                        {formatCurrency(order.totalAmount)}
                      </span>
                    </div>
                  </div>

                  {/* Items List */}
                  <div className="py-3 space-y-2.5">
                    {order.orderItems?.map((item: any) => (
                      <div key={item.id} className="flex items-center justify-between text-xs text-[rgba(237,230,214,0.85)]">
                        <div className="flex items-center gap-2.5">
                          {item.imageUrl && (
                            <div className="w-9 h-9 rounded-[2px] bg-[#14110F] border border-[rgba(176,141,87,0.15)] p-0.5 flex-shrink-0 flex items-center justify-center">
                              <img src={item.imageUrl} alt={item.name} className="w-full h-full object-contain" />
                            </div>
                          )}
                          <div>
                            <span className="font-semibold text-[#EDE6D6]">{item.brand}</span> — {item.name}{' '}
                            <span className="text-[rgba(237,230,214,0.40)] font-mono">(x{item.quantity})</span>
                          </div>
                        </div>
                        <span className="font-mono text-[#B08D57]">{formatCurrency(item.price * item.quantity)}</span>
                      </div>
                    ))}
                  </div>

                  {/* Shipment Tracking Summary Card */}
                  <div className="bg-[#141210] border border-[rgba(176,141,87,0.08)] rounded-[2px] p-3 flex flex-wrap items-center justify-between gap-3 text-xs text-[rgba(237,230,214,0.60)]">
                    <div className="flex items-center gap-2">
                      <Truck className="w-3.5 h-3.5 text-[#B08D57]" />
                      <span className="font-mono text-[11px]">
                        Tracking: <strong className="text-[#EDE6D6] font-semibold">{trackingCode}</strong>
                      </span>
                    </div>
                    <div className="flex items-center gap-4 text-[11px] font-mono">
                      <span>Carrier: <span className="text-[rgba(237,230,214,0.80)]">{carrier}</span></span>
                      <span>Est. Delivery: <span className="text-[#B08D57]">{estDelivery}</span></span>
                    </div>
                  </div>

                  {/* Action Buttons Row */}
                  <div className="flex flex-wrap items-center justify-between gap-3 mt-4 pt-3 border-t border-[rgba(176,141,87,0.08)]">
                    <span className="text-[10px] text-[rgba(237,230,214,0.45)] font-mono">
                      Ordered on {new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })} · Payment: {order.paymentMethod?.toUpperCase()}
                    </span>

                    <div className="flex flex-wrap items-center gap-2">
                      <Button variant="ghost" size="sm" asChild>
                        <Link href={`/orders/${order.orderReference}`}>
                          View Order
                        </Link>
                      </Button>
                      <Button variant="primary" size="sm" asChild>
                        <Link href={`/orders/${order.orderReference}/track`} className="flex items-center gap-1.5">
                          <Truck className="w-3.5 h-3.5" />
                          <span>Track Order</span>
                        </Link>
                      </Button>
                      <Link
                        href={`/orders/${order.orderReference}/certificate`}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[2px] bg-[rgba(176,141,87,0.10)] border border-[rgba(176,141,87,0.20)] text-[#B08D57] hover:bg-[#B08D57] hover:text-[#0E0C0A] transition-colors text-xs font-mono uppercase tracking-wider"
                      >
                        <Shield className="w-3 h-3" />
                        <span>Certificate</span>
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Service Bookings / Service & Restoration */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-mono text-xs tracking-widest uppercase text-[#B08D57] font-semibold flex items-center gap-2">
            <Wrench className="w-4 h-4" />
            <span>Service & Restoration Bookings ({bookings.length})</span>
          </h2>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/services/repair" className="text-xs font-mono uppercase tracking-wider text-[rgba(237,230,214,0.60)] hover:text-[#B08D57]">
              Book Service <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </Button>
        </div>

        {bookings.length === 0 ? (
          <div className="bg-[#1E1A17] border border-[rgba(176,141,87,0.08)] rounded-[2px] p-8 text-center">
            <Wrench className="w-8 h-8 text-[rgba(176,141,87,0.30)] mx-auto mb-2" />
            <p className="text-sm text-[rgba(237,230,214,0.50)]">No watch repair or maintenance bookings yet.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {bookings.map((booking) => {
              const bookingCost = booking.finalPrice ?? booking.estimatedPrice ?? 8500;
              const estCompletion = new Date(new Date(booking.scheduledDate).getTime() + 5 * 24 * 60 * 60 * 1000).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

              return (
                <div key={booking.id} className="bg-[#1E1A17] border border-[rgba(176,141,87,0.12)] hover:border-[rgba(176,141,87,0.25)] rounded-[2px] p-5 sm:p-6 transition-colors">
                  {/* Top Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[rgba(176,141,87,0.08)]">
                    <div className="flex items-center gap-2.5">
                      <Badge variant="brass">Service</Badge>
                      <span className="font-mono text-xs text-[#B08D57] font-semibold">{booking.bookingReference}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`px-2 py-0.5 rounded-[1px] font-mono text-[9px] uppercase tracking-wider ${
                        booking.paymentStatus === 'FULLY_PAID' || booking.paymentStatus === 'PAID'
                          ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-800/40'
                          : 'bg-amber-950/60 text-amber-300 border border-amber-800/40'
                      }`}>
                        {booking.paymentStatus}
                      </span>
                      <span className={`font-mono text-[10px] uppercase font-semibold tracking-wider ${statusColor[booking.status] ?? 'text-[#EDE6D6]'}`}>
                        {booking.status.replace(/_/g, ' ')}
                      </span>
                      <span className="font-mono text-sm text-[#B08D57] font-semibold">
                        {formatCurrency(bookingCost)}
                      </span>
                    </div>
                  </div>

                  {/* Service & Timepiece Info */}
                  <div className="py-3 space-y-1.5">
                    <p className="text-base text-[#EDE6D6] font-display">{booking.serviceType}</p>
                    <p className="text-xs text-[rgba(237,230,214,0.65)]">
                      <span className="font-semibold text-[#EDE6D6]">
                        {booking.watchBrand ? `${booking.watchBrand} ${booking.watchModel || ''}` : 'Timepiece'}
                      </span>
                      {booking.watchReferenceNumber && <span className="font-mono text-[11px] text-[rgba(237,230,214,0.40)]"> · Ref: {booking.watchReferenceNumber}</span>}
                    </p>
                    {booking.technician?.user && (
                      <p className="text-xs text-[#B08D57] font-medium pt-1">
                        Assigned Master Horologist: {booking.technician.user.name}
                      </p>
                    )}
                  </div>

                  {/* Schedule & Intake Summary */}
                  <div className="bg-[#141210] border border-[rgba(176,141,87,0.08)] rounded-[2px] p-3 flex flex-wrap items-center justify-between gap-3 text-xs text-[rgba(237,230,214,0.60)]">
                    <div className="flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 text-[#B08D57]" />
                      <span>
                        Appointment: <strong className="text-[#EDE6D6]">{new Date(booking.scheduledDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} ({booking.scheduledTimeStart} - {booking.scheduledTimeEnd})</strong>
                      </span>
                    </div>
                    <div className="font-mono text-[11px]">
                      Est. Completion: <span className="text-[#B08D57] font-semibold">{estCompletion}</span>
                    </div>
                  </div>

                  {/* Action Buttons Row */}
                  <div className="flex flex-wrap items-center justify-between gap-3 mt-4 pt-3 border-t border-[rgba(176,141,87,0.08)]">
                    <span className="text-[10px] text-[rgba(237,230,214,0.45)] font-mono">
                      Service Request #{booking.bookingReference}
                    </span>

                    <div className="flex items-center gap-2">
                      <Button variant="ghost" size="sm" asChild>
                        <Link href={`/services/${booking.id}`}>
                          View Service
                        </Link>
                      </Button>
                      <Button variant="primary" size="sm" asChild>
                        <Link href={`/service-tracking/${booking.id}`} className="flex items-center gap-1.5">
                          <Wrench className="w-3.5 h-3.5" />
                          <span>Track Service</span>
                        </Link>
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Credits Tab ──────────────────────────────────────────────
function CreditsTab() {
  const transactions = [
    { id: 'tx-1', type: 'credit', desc: 'Trade-in completion — TAG Heuer Aquaracer', amount: 24000, date: '2024-08-30' },
    { id: 'tx-2', type: 'credit', desc: 'Loyalty reward — 2 year anniversary', amount: 5000, date: '2024-03-15' },
    { id: 'tx-3', type: 'debit', desc: 'Repair service — Rolex full overhaul (partial)', amount: 8000, date: '2024-11-15' },
    { id: 'tx-4', type: 'credit', desc: 'Referral bonus — Meera Iyer', amount: 3000, date: '2024-07-22' },
    { id: 'tx-5', type: 'credit', desc: 'Workshop attendance reward', amount: 2000, date: '2024-08-03' },
    { id: 'tx-6', type: 'debit', desc: 'Workshop booking', amount: 28000, date: '2024-08-03' },
  ];

  const offers = [
    { title: '15% off next full service', desc: 'Valid on any full service & overhaul. Expires 31 Dec 2025.', code: 'LOYAL15' },
    { title: '₹5,000 trade-in top-up', desc: 'Additional credit when you trade in your next watch before year end.', code: 'TRADE25' },
  ];

  return (
    <div className="space-y-8">
      {/* Balance */}
      <div className="bg-[#1E1A17] border border-[rgba(176,141,87,0.15)] rounded-[2px] p-6 flex items-center justify-between">
        <div>
          <p className="font-mono text-[10px] tracking-widest uppercase text-[rgba(237,230,214,0.40)] mb-2">Available Credits</p>
          <p className="font-mono text-3xl text-[#B08D57]">{formatCurrency(48500)}</p>
          <p className="text-xs text-[rgba(237,230,214,0.45)] mt-1">Redeemable on purchases, repairs, and workshops</p>
        </div>
        <Button variant="primary" size="md" asChild>
          <Link href="/shop">Use Credits</Link>
        </Button>
      </div>

      {/* Active offers */}
      <div>
        <h2 className="font-mono text-[10px] tracking-widest uppercase text-[rgba(237,230,214,0.35)] mb-4">Active Offers</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {offers.map((offer) => (
            <div key={offer.code} className="bg-[#1E1A17] border border-[rgba(176,141,87,0.15)] rounded-[2px] p-5">
              <p className="font-display text-base text-[#EDE6D6] mb-2">{offer.title}</p>
              <p className="text-xs text-[rgba(237,230,214,0.55)] leading-relaxed mb-3">{offer.desc}</p>
              <div className="flex items-center justify-between">
                <code className="font-mono text-[10px] tracking-widest uppercase text-[#B08D57] bg-[rgba(176,141,87,0.08)] border border-[rgba(176,141,87,0.20)] px-2 py-1 rounded-[2px]">
                  {offer.code}
                </code>
                <Button variant="ghost" size="sm">Apply</Button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Transaction history */}
      <div>
        <h2 className="font-mono text-[10px] tracking-widest uppercase text-[rgba(237,230,214,0.35)] mb-4">Transaction History</h2>
        <div className="space-y-2">
          {transactions.map((tx) => (
            <div key={tx.id} className="flex items-center justify-between gap-4 bg-[#1E1A17] border border-[rgba(176,141,87,0.06)] rounded-[2px] px-4 py-3">
              <div className="flex-1 min-w-0">
                <p className="text-sm text-[rgba(237,230,214,0.70)] truncate">{tx.desc}</p>
                <p className="font-mono text-[10px] text-[rgba(237,230,214,0.30)] mt-0.5">
                  {new Date(tx.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                </p>
              </div>
              <p className={`font-mono text-sm flex-shrink-0 ${tx.type === 'credit' ? 'text-emerald-400' : 'text-[rgba(237,230,214,0.45)]'}`}>
                {tx.type === 'credit' ? '+' : '−'}{formatCurrency(tx.amount)}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Settings Tab ─────────────────────────────────────────────
function SettingsTab({
  profile,
  onProfileUpdate,
}: {
  profile: UserProfile | null;
  onProfileUpdate: (updated: Partial<UserProfile>) => void;
}) {
  const { data: session, update } = useSession();
  const [isEditing, setIsEditing] = React.useState(false);
  const [name, setName] = React.useState(profile?.name || session?.user?.name || '');
  const [phone, setPhone] = React.useState(profile?.phone || session?.user?.phone || '');
  const [isSaving, setIsSaving] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{ type: 'success' | 'error'; text: string } | null>(null);

  React.useEffect(() => {
    if (profile) {
      if (profile.name !== undefined && profile.name !== null) setName(profile.name);
      if (profile.phone !== undefined && profile.phone !== null) setPhone(profile.phone);
    } else if (session?.user) {
      if (session.user.name) setName(session.user.name);
      if (session.user.phone) setPhone(session.user.phone);
    }
  }, [profile, session?.user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setFeedback(null);

    try {
      const res = await fetch('/api/user/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, phone }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? 'Failed to update profile');
      }

      if (data.user) {
        onProfileUpdate(data.user);
      }

      await update({
        user: { name, phone },
      });

      setIsEditing(false);
      setFeedback({ type: 'success', text: 'Profile updated successfully.' });
      setTimeout(() => setFeedback(null), 3500);
    } catch (err: unknown) {
      const error = err as Error;
      setFeedback({ type: 'error', text: error.message });
    } finally {
      setIsSaving(false);
    }
  };

  const [notifications, setNotifications] = React.useState({
    service_reminders: true,
    promotional: false,
    vault_alerts: true,
    community: false,
    new_arrivals: true,
  });

  return (
    <div className="space-y-8 max-w-xl">
      {/* Profile */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-mono text-[10px] tracking-widest uppercase text-[rgba(237,230,214,0.35)]">Profile</h2>
          {!isEditing ? (
            <Button variant="ghost" size="sm" onClick={() => setIsEditing(true)}>
              <Edit2 className="w-3.5 h-3.5 mr-1" /> Edit Profile
            </Button>
          ) : (
            <button
              onClick={() => {
                setIsEditing(false);
                setName(session?.user?.name ?? '');
                setPhone(session?.user?.phone ?? '');
                setFeedback(null);
              }}
              className="text-xs text-[rgba(237,230,214,0.4)] hover:text-[#EDE6D6] flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" /> Cancel
            </button>
          )}
        </div>

        {feedback && (
          <div
            className={`p-3 rounded text-xs mb-3 flex items-center gap-2 border ${
              feedback.type === 'success'
                ? 'bg-emerald-950/40 border-emerald-500/30 text-emerald-300'
                : 'bg-red-950/40 border-red-500/30 text-red-300'
            }`}
          >
            {feedback.type === 'success' ? <Check className="w-4 h-4" /> : <X className="w-4 h-4" />}
            {feedback.text}
          </div>
        )}

        <div className="bg-[#1E1A17] border border-[rgba(176,141,87,0.10)] rounded-[2px] p-5 space-y-4">
          {isEditing ? (
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="font-mono text-[9px] tracking-widest uppercase text-[rgba(237,230,214,0.45)] block mb-1.5">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-[#14110F] border border-[rgba(176,141,87,0.25)] rounded-[2px] px-3 py-2 text-sm text-[#EDE6D6] focus:border-[#B08D57] focus:outline-none"
                />
              </div>

              <div>
                <label className="font-mono text-[9px] tracking-widest uppercase text-[rgba(237,230,214,0.45)] block mb-1.5">
                  Email Address (Read-only)
                </label>
                <input
                  type="email"
                  disabled
                  value={session?.user?.email ?? ''}
                  className="w-full bg-[#14110F]/50 border border-[rgba(176,141,87,0.10)] rounded-[2px] px-3 py-2 text-sm text-[rgba(237,230,214,0.4)] cursor-not-allowed"
                />
              </div>

              <div>
                <label className="font-mono text-[9px] tracking-widest uppercase text-[rgba(237,230,214,0.45)] block mb-1.5">
                  Phone Number
                </label>
                <input
                  type="tel"
                  placeholder="+91 98765 43210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full bg-[#14110F] border border-[rgba(176,141,87,0.25)] rounded-[2px] px-3 py-2 text-sm text-[#EDE6D6] focus:border-[#B08D57] focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[rgba(176,141,87,0.10)]">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsEditing(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm" disabled={isSaving}>
                  {isSaving ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin mr-1" /> Saving...
                    </>
                  ) : (
                    <>
                      <Check className="w-3.5 h-3.5 mr-1" /> Save Changes
                    </>
                  )}
                </Button>
              </div>
            </form>
          ) : (
            <>
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="font-mono text-[9px] tracking-widest uppercase text-[rgba(237,230,214,0.35)] mb-0.5">Full Name</p>
                  <p className="text-sm text-[#EDE6D6]">{profile?.name || session?.user?.name || 'Valued Collector'}</p>
                </div>
                <Button variant="ghost" size="sm" onClick={() => setIsEditing(true)}>Edit</Button>
              </div>

              <div className="flex items-center justify-between gap-4 border-t border-[rgba(176,141,87,0.06)] pt-3">
                <div>
                  <p className="font-mono text-[9px] tracking-widest uppercase text-[rgba(237,230,214,0.35)] mb-0.5">Email Address</p>
                  <p className="text-sm text-[rgba(237,230,214,0.70)]">{profile?.email || session?.user?.email || '—'}</p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 border-t border-[rgba(176,141,87,0.06)] pt-3">
                <div>
                  <p className="font-mono text-[9px] tracking-widest uppercase text-[rgba(237,230,214,0.35)] mb-0.5">Phone</p>
                  <p className="text-sm text-[rgba(237,230,214,0.70)]">{profile?.phone || session?.user?.phone || 'Not added'}</p>
                </div>
                <Button variant="ghost" size="sm" onClick={() => setIsEditing(true)}>Edit</Button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Notifications */}
      <div>
        <h2 className="font-mono text-[10px] tracking-widest uppercase text-[rgba(237,230,214,0.35)] mb-4">Notifications</h2>
        <div className="bg-[#1E1A17] border border-[rgba(176,141,87,0.10)] rounded-[2px] divide-y divide-[rgba(176,141,87,0.06)]">
          {[
            { key: 'service_reminders', label: 'Service Reminders', desc: 'Alerts when watches in your Vault are due for service' },
            { key: 'vault_alerts', label: 'Vault Alerts', desc: 'Health status changes and warranty expiry warnings' },
            { key: 'new_arrivals', label: 'New Arrivals', desc: 'Notifications when brands you follow have new stock' },
            { key: 'promotional', label: 'Offers & Promotions', desc: 'Member-exclusive deals and credit earning opportunities' },
            { key: 'community', label: 'Community', desc: 'Replies and reactions to your community posts' },
          ].map((pref) => (
            <div key={pref.key} className="flex items-center justify-between gap-4 px-5 py-4">
              <div>
                <p className="text-sm text-[rgba(237,230,214,0.70)]">{pref.label}</p>
                <p className="text-xs text-[rgba(237,230,214,0.40)] mt-0.5">{pref.desc}</p>
              </div>
              <button
                onClick={() => setNotifications((n) => ({ ...n, [pref.key]: !n[pref.key as keyof typeof n] }))}
                className={`relative w-10 h-5 rounded-full transition-colors flex-shrink-0 ${
                  notifications[pref.key as keyof typeof notifications] ? 'bg-[#B08D57]' : 'bg-[rgba(237,230,214,0.12)]'
                }`}
                aria-checked={notifications[pref.key as keyof typeof notifications]}
                role="switch"
                aria-label={pref.label}
              >
                <span
                  className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
                    notifications[pref.key as keyof typeof notifications] ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Account Settings & Sign Out */}
      <div>
        <h2 className="font-mono text-[10px] tracking-widest uppercase text-[rgba(237,230,214,0.35)] mb-4">Account Controls</h2>
        <div className="bg-[#1E1A17] border border-[rgba(176,141,87,0.10)] rounded-[2px] p-5 space-y-3">
          <Button variant="subtle" size="md" className="w-full justify-start gap-3" asChild>
            <Link href="/account/settings">
              <Settings className="w-4 h-4 text-[#B08D57]" /> Advanced Settings & Password
            </Link>
          </Button>
          <Button
            variant="ghost"
            size="md"
            onClick={() => handleCompleteSignOut('/')}
            className="w-full justify-start gap-3 text-red-400 hover:text-red-300"
          >
            <LogOut className="w-4 h-4" /> Sign Out
          </Button>
        </div>
      </div>
    </div>
  );
}
