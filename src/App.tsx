import { useState, useEffect, useRef } from "react";
import { BrowserRouter as Router, Routes, Route, Link, useNavigate, useParams, Navigate } from "react-router-dom";
import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from "react-leaflet";
import L from "leaflet";
import { 
  Search, 
  PlusCircle, 
  Bell, 
  LogOut, 
  User, 
  Package, 
  MapPin, 
  Calendar, 
  CheckCircle, 
  AlertCircle,
  Menu,
  X,
  Edit,
  Trash2,
  ChevronRight,
  PieChart as PieChartIcon,
  Filter,
  MessageSquare,
  Trophy,
  Map as MapIcon,
  Send,
  LayoutDashboard,
  Settings
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from "recharts";
import { Analytics } from '@vercel/analytics/react';

// --- Types ---
interface User {
  id: number;
  name: string;
  email: string;
  role: "student" | "admin";
}

interface Item {
  id: number;
  user_id: number;
  item_name: string;
  category: string;
  sub_category?: string;
  location: string;
  lat: number | null;
  lng: number | null;
  date: string;
  photo: string | null;
  type: "lost" | "found";
  status: "active" | "found";
  verification_status: "pending" | "verified" | "rejected" | "flagged";
  description?: string;
  reporter_name?: string;
  created_at: string;
}

interface Message {
  id: number;
  sender_id: number;
  receiver_id: number;
  item_id: number;
  content: string;
  sender_name: string;
  created_at: string;
}

interface LeaderboardUser {
  name: string;
  points: number;
}

interface Notification {
  id: number;
  message: string;
  is_read: number;
  created_at: string;
}

// --- Components ---

const Sidebar = ({ user, onLogout, notifications }: { user: User | null, onLogout: () => void, notifications: Notification[] }) => {
  const navigate = useNavigate();
  if (!user) return null;

  const navItems = [
    { icon: LayoutDashboard, label: "Dashboard", path: "/" },
    { icon: AlertCircle, label: "Lost Items", path: "/lost" },
    { icon: CheckCircle, label: "Found Items", path: "/found" },
    { icon: MapIcon, label: "Campus Map", path: "/map" },
    { icon: Trophy, label: "Leaderboard", path: "/leaderboard" },
    { icon: PlusCircle, label: "Report Item", path: "/report" },
  ];

  return (
    <div className="w-64 bg-navy-dark min-h-screen flex flex-col text-white fixed left-0 top-0 z-50">
      <div className="p-6 flex items-center gap-3 border-b border-white/10">
        <div className="bg-teal-primary p-2 rounded-lg">
          <Package className="w-6 h-6 text-white" />
        </div>
        <span className="font-black text-xl tracking-tighter">RECLAIM</span>
      </div>

      <nav className="flex-grow p-4 space-y-2">
        {navItems.map((item) => (
          <Link 
            key={item.path}
            to={item.path}
            className="flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-white/5 transition-all group"
          >
            <item.icon className="w-5 h-5 text-gray-400 group-hover:text-teal-primary transition-colors" />
            <span className="font-medium text-sm text-gray-300 group-hover:text-white">{item.label}</span>
          </Link>
        ))}
      </nav>

      <div className="p-4 border-t border-white/10">
        <div className="flex items-center gap-3 px-4 py-3 mb-2">
          <div className="w-8 h-8 bg-teal-primary/20 rounded-full flex items-center justify-center text-teal-primary font-bold text-xs">
            {user.name.charAt(0)}
          </div>
          <div className="flex-grow overflow-hidden">
            <p className="text-xs font-bold truncate">{user.name}</p>
            <p className="text-[10px] text-gray-500 uppercase tracking-widest">{user.role}</p>
          </div>
        </div>
        <button 
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-red-500/10 text-red-400 transition-all"
        >
          <LogOut className="w-5 h-5" />
          <span className="font-medium text-sm">Logout</span>
        </button>
      </div>
    </div>
  );
};

const Navbar = ({ user, notifications }: { user: User | null, notifications: Notification[] }) => {
  const [showNotifications, setShowNotifications] = useState(false);
  const unreadCount = notifications.filter(n => !n.is_read).length;

  if (!user) return (
    <nav className="bg-white border-b border-gray-100 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center space-x-2">
          <Package className="w-6 h-6 text-teal-primary" />
          <span className="font-black text-xl text-navy-dark tracking-tighter">RECLAIM</span>
        </Link>
        <div className="flex items-center space-x-4">
          <Link to="/login" className="text-sm font-bold text-gray-500 hover:text-teal-primary">Login</Link>
          <Link to="/register" className="btn-teal py-2 px-6">Join Now</Link>
        </div>
      </div>
    </nav>
  );

  return (
    <nav className="bg-white/80 backdrop-blur-md border-b border-gray-100 sticky top-0 z-40">
      <div className="px-8 h-16 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <h2 className="text-sm font-bold text-navy-dark uppercase tracking-widest opacity-50">Campus Smart System</h2>
        </div>
        
        <div className="flex items-center space-x-6">
          <div className="relative">
            <button 
              onClick={() => setShowNotifications(!showNotifications)}
              className="p-2 text-gray-400 hover:text-teal-primary transition-colors relative"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center border-2 border-white">
                  {unreadCount}
                </span>
              )}
            </button>
            
            <AnimatePresence>
              {showNotifications && (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden z-50"
                >
                  <div className="p-4 bg-navy-dark text-white flex items-center justify-between">
                    <span className="font-bold text-sm">Notifications</span>
                    <span className="text-[10px] uppercase tracking-widest opacity-50">{unreadCount} New</span>
                  </div>
                  <div className="max-h-96 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="p-8 text-center text-gray-400 text-sm italic">No notifications yet</div>
                    ) : (
                      notifications.map(n => (
                        <div key={n.id} className={`p-4 border-b border-gray-50 hover:bg-gray-50 transition-colors ${!n.is_read ? 'bg-teal-50/30' : ''}`}>
                          <p className="text-sm text-gray-700 leading-relaxed">{n.message}</p>
                          <p className="text-[10px] text-gray-400 mt-2">{new Date(n.created_at).toLocaleString()}</p>
                        </div>
                      ))
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          <div className="h-6 w-px bg-gray-200"></div>
          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <p className="text-xs font-bold text-navy-dark">{user.name}</p>
              <p className="text-[10px] text-teal-primary font-bold uppercase tracking-widest">{user.role}</p>
            </div>
            <div className="w-10 h-10 bg-navy-dark rounded-xl flex items-center justify-center text-white font-bold">
              {user.name.charAt(0)}
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
};

const ChatModal = ({ itemId, receiverId, itemName, currentUserId, onClose }: { itemId: number, receiverId: number, itemName: string, currentUserId: number, onClose: () => void }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);

  const fetchMessages = async () => {
    const res = await fetch(`/api/messages/${itemId}`);
    const data = await res.json();
    if (data.success) setMessages(data.messages);
    setLoading(false);
  };

  useEffect(() => {
    fetchMessages();
    const interval = setInterval(fetchMessages, 5000);
    return () => clearInterval(interval);
  }, [itemId]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    const res = await fetch("/api/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ item_id: itemId, receiver_id: receiverId, content: newMessage }),
    });

    if (res.ok) {
      setNewMessage("");
      fetchMessages();
    }
  };

  return (
    <div className="fixed inset-0 bg-navy-dark/80 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden flex flex-col h-[600px]"
      >
        <div className="bg-navy-dark p-6 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-teal-primary/20 p-2 rounded-xl">
              <MessageSquare className="w-5 h-5 text-teal-primary" />
            </div>
            <div>
              <h3 className="font-bold">Chat regarding item</h3>
              <p className="text-xs text-gray-400 truncate max-w-[200px]">{itemName}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div ref={scrollRef} className="flex-grow p-6 overflow-y-auto space-y-4 bg-gray-50">
          {loading ? (
            <div className="flex justify-center py-12">
              <div className="w-8 h-8 border-4 border-teal-primary border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : messages.length === 0 ? (
            <div className="text-center py-12">
              <div className="bg-white w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 shadow-sm">
                <MessageSquare className="w-8 h-8 text-gray-200" />
              </div>
              <p className="text-gray-400 text-sm">No messages yet. Start the conversation!</p>
            </div>
          ) : (
            messages.map((m) => (
              <div key={m.id} className={`flex flex-col ${m.sender_id === currentUserId ? 'items-end' : 'items-start'}`}>
                <div className={`max-w-[80%] p-4 rounded-2xl text-sm ${m.sender_id === currentUserId ? 'bg-teal-primary text-white rounded-tr-none' : 'bg-white border border-gray-100 text-navy-dark rounded-tl-none shadow-sm'}`}>
                  {m.content}
                </div>
                <span className="text-[10px] text-gray-400 mt-1 px-1">
                  {m.sender_name} • {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            ))
          )}
        </div>

        <form onSubmit={handleSend} className="p-4 bg-white border-t border-gray-100 flex gap-2">
          <input 
            type="text" 
            placeholder="Type your message..."
            className="flex-grow px-4 py-3 rounded-xl bg-gray-50 border-none focus:ring-2 focus:ring-teal-primary outline-none text-sm transition-all"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
          />
          <button type="submit" className="bg-teal-primary text-white p-3 rounded-xl hover:opacity-90 transition-all">
            <Send className="w-5 h-5" />
          </button>
        </form>
      </motion.div>
    </div>
  );
};

const CampusMap = () => {
  const [items, setItems] = useState<Item[]>([]);
  const navigate = useNavigate();

  // AVNIET College Coordinates (Approximate)
  const center: [number, number] = [17.2085, 78.5875];

  const landmarks = [
    { name: "Block A", pos: [17.2090, 78.5870] as [number, number] },
    { name: "Block B", pos: [17.2085, 78.5870] as [number, number] },
    { name: "Block C", pos: [17.2080, 78.5870] as [number, number] },
    { name: "Block D", pos: [17.2085, 78.5880] as [number, number] },
    { name: "Block E", pos: [17.2080, 78.5880] as [number, number] },
    { name: "Canteen (Back of B)", pos: [17.2086, 78.5865] as [number, number] },
    { name: "Amphi (Back of B)", pos: [17.2084, 78.5865] as [number, number] },
    { name: "Playground", pos: [17.2082, 78.5860] as [number, number] },
  ];

  useEffect(() => {
    fetch("/api/items")
      .then(res => res.json())
      .then(data => {
        if (data.success) setItems(data.items.filter((i: Item) => i.lat && i.lng));
      });
  }, []);

  // Fix for Leaflet default icon issue
  useEffect(() => {
    delete (L.Icon.Default.prototype as any)._getIconUrl;
    L.Icon.Default.mergeOptions({
      iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
      iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
      shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
    });
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-navy-dark">Campus Map</h1>
        <p className="text-gray-500">Real-time visualization of reports at AVNIET College</p>
      </div>

      <div className="bg-white rounded-3xl shadow-xl border border-gray-100 overflow-hidden h-[600px] relative">
        <MapContainer center={center} zoom={18} scrollWheelZoom={false}>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          
          {/* Landmarks */}
          {landmarks.map(mark => (
            <Marker key={mark.name} position={mark.pos} icon={new L.DivIcon({
              className: 'custom-div-icon',
              html: `<div style="background-color: #028090; color: white; padding: 4px 8px; border-radius: 8px; font-size: 10px; font-weight: bold; white-space: nowrap; border: 2px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.2);">${mark.name}</div>`,
              iconSize: [60, 20],
              iconAnchor: [30, 10]
            })}>
              <Popup>{mark.name}</Popup>
            </Marker>
          ))}

          {/* Items */}
          {items.map(item => (
            <Marker 
              key={item.id} 
              position={[item.lat!, item.lng!]}
              icon={new L.Icon({
                iconUrl: item.type === 'lost' 
                  ? 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png' 
                  : 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
                shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
                iconSize: [25, 41],
                iconAnchor: [12, 41],
                popupAnchor: [1, -34],
                shadowSize: [41, 41]
              })}
            >
              <Popup>
                <div className="p-2 min-w-[150px]">
                  <h3 className="font-bold text-navy-dark m-0">{item.item_name}</h3>
                  <p className="text-xs text-gray-500 m-0 mb-2">{item.location}</p>
                  <div className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded inline-block ${item.type === 'lost' ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600'}`}>
                    {item.type}
                  </div>
                  <button 
                    onClick={() => navigate(item.type === 'lost' ? '/lost' : '/found')}
                    className="mt-3 w-full bg-navy-dark text-white py-1.5 rounded-lg text-[10px] font-bold"
                  >
                    View Details
                  </button>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>

      <div className="mt-6 flex flex-wrap gap-4">
        <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-xl border border-gray-100 shadow-sm">
          <div className="w-3 h-3 rounded-full bg-red-500"></div>
          <span className="text-xs font-bold text-gray-600">Lost Items</span>
        </div>
        <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-xl border border-gray-100 shadow-sm">
          <div className="w-3 h-3 rounded-full bg-green-500"></div>
          <span className="text-xs font-bold text-gray-600">Found Items</span>
        </div>
        <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-xl border border-gray-100 shadow-sm">
          <div className="w-3 h-3 rounded-full bg-teal-primary"></div>
          <span className="text-xs font-bold text-gray-600">Campus Landmarks</span>
        </div>
      </div>
    </div>
  );
};

const Leaderboard = () => {
  const [topUsers, setTopUsers] = useState<LeaderboardUser[]>([]);

  useEffect(() => {
    fetch("/api/leaderboard")
      .then(res => res.json())
      .then(data => {
        if (data.success) setTopUsers(data.topUsers);
      });
  }, []);

  return (
    <div className="max-w-4xl mx-auto px-8 py-12">
      <div className="text-center mb-12">
        <div className="bg-teal-primary/10 w-20 h-20 rounded-3xl flex items-center justify-center mx-auto mb-6">
          <Trophy className="w-10 h-10 text-teal-primary" />
        </div>
        <h1 className="text-4xl font-black text-navy-dark tracking-tighter mb-2">Campus Heroes</h1>
        <p className="text-gray-500">Honoring those who help keep our campus connected</p>
      </div>

      <div className="bg-white rounded-[40px] shadow-2xl border border-gray-100 overflow-hidden">
        <div className="p-8 bg-navy-dark text-white flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-widest opacity-50">Rank & Name</span>
          <span className="text-xs font-bold uppercase tracking-widest opacity-50">Karma Points</span>
        </div>
        <div className="divide-y divide-gray-50">
          {topUsers.map((u, i) => (
            <motion.div 
              key={u.name}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.1 }}
              className="p-8 flex items-center justify-between hover:bg-gray-50 transition-colors group"
            >
              <div className="flex items-center gap-6">
                <span className={`text-2xl font-black ${i < 3 ? 'text-teal-primary' : 'text-gray-200'}`}>
                  {(i + 1).toString().padStart(2, '0')}
                </span>
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-navy-dark rounded-2xl flex items-center justify-center text-white font-bold text-lg group-hover:scale-110 transition-transform">
                    {u.name.charAt(0)}
                  </div>
                  <div>
                    <p className="font-bold text-navy-dark">{u.name}</p>
                    {i === 0 && <span className="text-[10px] bg-teal-50 text-teal-700 px-2 py-0.5 rounded-full font-bold uppercase tracking-widest">Top Contributor</span>}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-2xl font-black text-navy-dark">{u.points}</span>
                <div className="w-2 h-2 rounded-full bg-teal-primary animate-pulse"></div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
};

const ItemCard = ({ item, user, isAdmin, onEdit, onDelete, onMarkFound, onVerify }: { 
  item: Item, 
  user: User | null,
  isAdmin?: boolean, 
  onEdit?: (id: number) => void, 
  onDelete?: (id: number) => void,
  onMarkFound?: (id: number) => void,
  onVerify?: (id: number, status: string) => void
}) => {
  const [showChat, setShowChat] = useState(false);
  return (
    <>
      <motion.div 
        layout
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="card flex flex-col h-full overflow-hidden hover:shadow-xl transition-all group"
      >
        <div className="relative h-48 bg-gray-200 overflow-hidden">
          {item.photo ? (
            <img 
              src={item.photo} 
              alt={item.item_name} 
              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-gray-400">
              <Package className="w-12 h-12 opacity-20" />
            </div>
          )}
          <div className="absolute top-3 left-3 flex gap-2">
            <div className={`px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider ${item.type === 'lost' ? 'bg-red-500 text-white' : 'bg-green-500 text-white'}`}>
              {item.type}
            </div>
            {item.verification_status !== 'verified' && (
              <div className={`px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider ${
                item.verification_status === 'pending' ? 'bg-yellow-500 text-white' : 
                item.verification_status === 'rejected' ? 'bg-gray-800 text-white' : 'bg-orange-500 text-white'
              }`}>
                {item.verification_status}
              </div>
            )}
          </div>
          
          {item.status === 'found' && (
            <div className="absolute inset-0 bg-navy-dark/60 flex items-center justify-center">
              <div className="bg-white text-navy-dark px-4 py-1 rounded-full font-bold text-sm flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-green-500" /> RECLAIMED
              </div>
            </div>
          )}
        </div>
        
        <div className="p-4 flex-grow">
          <div className="flex justify-between items-start mb-2">
            <div>
              <h3 className="font-bold text-lg leading-tight group-hover:text-teal-primary transition-colors">{item.item_name}</h3>
              {item.sub_category && <p className="text-xs text-teal-primary font-medium">{item.sub_category}</p>}
              {item.description && (
                <p className="text-xs text-gray-500 mt-1 line-clamp-2 italic">
                  {item.description.length > 80 ? `${item.description.substring(0, 80)}...` : item.description}
                </p>
              )}
            </div>
            <span className="text-[10px] bg-gray-100 px-2 py-1 rounded text-gray-500 font-bold uppercase whitespace-nowrap">{item.category}</span>
          </div>
          
          <div className="space-y-2 text-sm text-gray-600">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-teal-primary" />
              <span>{item.location}</span>
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-teal-primary" />
              <span>{new Date(item.date).toLocaleDateString()}</span>
            </div>
            {item.reporter_name && (
              <div className="flex items-center gap-2 pt-2 border-t border-gray-50 mt-2">
                <User className="w-4 h-4 text-gray-400" />
                <span className="text-xs italic">Reported by {item.reporter_name}</span>
              </div>
            )}
          </div>
        </div>

        <div className="px-4 pb-4 space-y-2">
          {!isAdmin && item.status === 'active' && (
            <div className="flex gap-2">
              <button 
                onClick={() => setShowChat(true)}
                className="flex-grow flex items-center justify-center gap-2 py-2 rounded-xl bg-navy-dark text-white text-xs font-bold hover:bg-navy-light transition-all"
              >
                <MessageSquare className="w-4 h-4" /> Message
              </button>
              {item.type === 'lost' && onMarkFound && (
                <button 
                  onClick={() => onMarkFound(item.id)}
                  className="flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-green-50 text-green-600 border border-green-200 text-xs font-bold hover:bg-green-100 transition-all"
                  title="I found this item!"
                >
                  <CheckCircle className="w-4 h-4" /> Found
                </button>
              )}
            </div>
          )}

          {isAdmin && item.verification_status === 'pending' && (
            <div className="flex gap-2">
              <button 
                onClick={() => onVerify?.(item.id, 'verified')}
                className="flex-1 bg-green-600 text-white text-[10px] font-bold py-2 rounded-lg hover:bg-green-700 transition-colors"
              >
                Verify
              </button>
              <button 
                onClick={() => onVerify?.(item.id, 'rejected')}
                className="flex-1 bg-gray-800 text-white text-[10px] font-bold py-2 rounded-lg hover:bg-gray-900 transition-colors"
              >
                Reject
              </button>
            </div>
          )}

          <div className="flex justify-between gap-2">
            {isAdmin ? (
              <>
                <button onClick={() => onEdit?.(item.id)} className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors">
                  <Edit className="w-4 h-4" />
                </button>
                {item.type === 'lost' && item.status === 'active' && (
                  <button onClick={() => onMarkFound?.(item.id)} className="flex-grow text-[10px] font-bold text-green-600 hover:bg-green-50 px-2 py-1 rounded-lg border border-green-200 transition-colors">
                    Mark Found
                  </button>
                )}
                <button onClick={() => onDelete?.(item.id)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                  <Trash2 className="w-4 h-4" />
                </button>
              </>
            ) : (
              onEdit && (
                <button onClick={() => onEdit(item.id)} className="w-full flex items-center justify-center gap-2 text-xs font-bold text-teal-primary hover:bg-teal-50 py-2 rounded-lg border border-teal-100 transition-colors">
                  <Edit className="w-4 h-4" /> Edit Report
                </button>
              )
            )}
          </div>
        </div>
      </motion.div>

      <AnimatePresence>
        {showChat && (
          <ChatModal 
            itemId={item.id} 
            receiverId={item.user_id} 
            itemName={item.item_name} 
            currentUserId={user?.id || 0}
            onClose={() => setShowChat(false)} 
          />
        )}
      </AnimatePresence>
    </>
  );
};

// --- Pages ---

const Login = ({ onLogin }: { onLogin: (user: User) => void }) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (data.success) {
      onLogin(data.user);
      navigate("/");
    } else {
      setError(data.error);
    }
  };

  return (
    <div className="min-h-[calc(100vh-64px)] flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8 border border-gray-100"
      >
        <div className="text-center mb-8">
          <div className="bg-teal-primary w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-teal-500/20">
            <Package className="w-8 h-8 text-white" />
          </div>
          <h2 className="text-3xl font-bold text-navy-dark">Welcome Back</h2>
          <p className="text-gray-500 mt-2">Sign in to Reclaim campus system</p>
        </div>

        {error && (
          <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm mb-6 flex items-center gap-2">
            <AlertCircle className="w-4 h-4" /> {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-1">Email Address</label>
            <input 
              type="email" 
              required 
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-teal-primary focus:ring-2 focus:ring-teal-primary/20 outline-none transition-all"
              placeholder="name@university.edu"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-1">Password</label>
            <input 
              type="password" 
              required 
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-teal-primary focus:ring-2 focus:ring-teal-primary/20 outline-none transition-all"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <button type="submit" className="w-full btn-teal py-4 text-lg shadow-lg shadow-teal-500/20">Sign In</button>
        </form>

        <div className="mt-8 pt-6 border-t border-gray-100 text-center space-y-2">
          <p className="text-sm text-gray-500">
            Don't have an account? <Link to="/register" className="text-teal-primary font-bold hover:underline">Register here</Link>
          </p>
          <Link to="/forgot-password" className="text-xs text-gray-400 hover:text-teal-primary">Forgot password?</Link>
        </div>
      </motion.div>
    </div>
  );
};

const Register = () => {
  const [formData, setFormData] = useState({ name: "", email: "", password: "", confirmPassword: "" });
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.password !== formData.confirmPassword) {
      return setError("Passwords do not match");
    }
    const res = await fetch("/api/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(formData),
    });
    const data = await res.json();
    if (data.success) {
      navigate("/login");
    } else {
      setError(data.error);
    }
  };

  return (
    <div className="min-h-[calc(100vh-64px)] flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8 border border-gray-100"
      >
        <h2 className="text-3xl font-bold text-navy-dark text-center mb-8">Create Account</h2>
        
        {error && (
          <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm mb-6 flex items-center gap-2">
            <AlertCircle className="w-4 h-4" /> {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-1">Full Name</label>
            <input 
              type="text" 
              required 
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-teal-primary focus:ring-2 focus:ring-teal-primary/20 outline-none transition-all"
              value={formData.name}
              onChange={(e) => setFormData({...formData, name: e.target.value})}
            />
          </div>
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-1">Email Address</label>
            <input 
              type="email" 
              required 
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-teal-primary focus:ring-2 focus:ring-teal-primary/20 outline-none transition-all"
              value={formData.email}
              onChange={(e) => setFormData({...formData, email: e.target.value})}
            />
          </div>
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-1">Password</label>
            <input 
              type="password" 
              required 
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-teal-primary focus:ring-2 focus:ring-teal-primary/20 outline-none transition-all"
              value={formData.password}
              onChange={(e) => setFormData({...formData, password: e.target.value})}
            />
          </div>
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-1">Confirm Password</label>
            <input 
              type="password" 
              required 
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-teal-primary focus:ring-2 focus:ring-teal-primary/20 outline-none transition-all"
              value={formData.confirmPassword}
              onChange={(e) => setFormData({...formData, confirmPassword: e.target.value})}
            />
          </div>
          <button type="submit" className="w-full btn-teal py-4 text-lg">Register</button>
        </form>
        <p className="mt-6 text-center text-sm text-gray-500">
          Already have an account? <Link to="/login" className="text-teal-primary font-bold hover:underline">Login</Link>
        </p>
      </motion.div>
    </div>
  );
};

const Dashboard = ({ user }: { user: User }) => {
  const [items, setItems] = useState<Item[]>([]);
  const [pendingItems, setPendingItems] = useState<Item[]>([]);
  const [activeTab, setActiveTab] = useState<"all" | "mine">("mine");
  const [searchQuery, setSearchQuery] = useState("");
  const navigate = useNavigate();

  const fetchData = async () => {
    const res = await fetch("/api/items");
    const data = await res.json();
    if (data.success) {
      setItems(data.items);
      if (user.role === 'admin') {
        setPendingItems(data.items.filter((i: Item) => i.verification_status === 'pending'));
        setActiveTab("all");
      } else {
        setActiveTab("mine");
      }
    }
  };

  useEffect(() => {
    fetchData();
  }, [user]);

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this report?")) return;
    const res = await fetch(`/api/items/${id}`, { method: "DELETE" });
    if (res.ok) fetchData();
  };

  const handleMarkFound = async (id: number) => {
    const res = await fetch(`/api/items/${id}/found`, { method: "POST" });
    if (res.ok) fetchData();
  };

  const handleVerify = async (id: number, status: string) => {
    const res = await fetch(`/api/items/${id}/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) fetchData();
  };

  const myItems = items.filter(i => i.user_id === user.id).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  const displayItems = (activeTab === "all" ? items : myItems).filter(i => 
    i.item_name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    (i.description && i.description.toLowerCase().includes(searchQuery.toLowerCase())) ||
    i.location.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Chart Data
  const categoryData = ["Money", "Gold", "Things", "Electronics", "Documents"].map(cat => ({
    name: cat,
    value: items.filter(i => i.category === cat).length
  })).filter(d => d.value > 0);

  const COLORS = ['#028090', '#0D1B2A', '#F59E0B', '#EF4444', '#10B981'];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-bold text-navy-dark">
            {user.role === 'admin' ? 'Admin Control Center' : `Welcome back, ${user.name}`}
          </h1>
          <p className="text-gray-500 mt-1">
            {user.role === 'admin' ? 'Manage all campus reports and matching' : 'Track your reported items and notifications'}
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
          <div className="relative flex-grow md:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input 
              type="text" 
              placeholder="Search reports..."
              className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 focus:border-teal-primary outline-none transition-all"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <Link to="/report" className="btn-teal flex items-center gap-2 whitespace-nowrap">
            <PlusCircle className="w-5 h-5" /> New Report
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-12">
        <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
            <div className="bg-teal-50 p-3 rounded-xl">
              <Package className="w-8 h-8 text-teal-primary" />
            </div>
            <div>
              <span className="text-2xl font-bold text-navy-dark">{items.length}</span>
              <p className="text-xs text-gray-500 uppercase tracking-wider font-bold">Total Campus Reports</p>
            </div>
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
            <div className="bg-red-50 p-3 rounded-xl">
              <AlertCircle className="w-8 h-8 text-red-500" />
            </div>
            <div>
              <span className="text-2xl font-bold text-navy-dark">{items.filter(i => i.type === 'lost' && i.status === 'active').length}</span>
              <p className="text-xs text-gray-500 uppercase tracking-wider font-bold">Active Lost</p>
            </div>
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
            <div className="bg-green-50 p-3 rounded-xl">
              <CheckCircle className="w-8 h-8 text-green-500" />
            </div>
            <div>
              <span className="text-2xl font-bold text-navy-dark">{items.filter(i => i.status === 'found').length}</span>
              <p className="text-xs text-gray-500 uppercase tracking-wider font-bold">Items Reclaimed</p>
            </div>
          </div>
          
          {/* My Stats */}
          <div className="sm:col-span-3 bg-navy-dark text-white p-6 rounded-2xl shadow-lg flex flex-col sm:flex-row justify-around items-center gap-6">
            <div className="text-center">
              <p className="text-teal-primary text-3xl font-bold">{myItems.length}</p>
              <p className="text-xs uppercase tracking-widest opacity-70">My Reports</p>
            </div>
            <div className="h-12 w-px bg-white/10 hidden sm:block"></div>
            <div className="text-center">
              <p className="text-teal-primary text-3xl font-bold">{myItems.filter(i => i.verification_status === 'verified').length}</p>
              <p className="text-xs uppercase tracking-widest opacity-70">Verified</p>
            </div>
            <div className="h-12 w-px bg-white/10 hidden sm:block"></div>
            <div className="text-center">
              <p className="text-teal-primary text-3xl font-bold">{myItems.filter(i => i.status === 'found').length}</p>
              <p className="text-xs uppercase tracking-widest opacity-70">Resolved</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col">
          <h3 className="text-sm font-bold text-navy-dark mb-4 flex items-center gap-2">
            <PieChartIcon className="w-4 h-4 text-teal-primary" /> Reports by Category
          </h3>
          <div className="h-48 w-full">
            {categoryData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    innerRadius={40}
                    outerRadius={60}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-gray-300 text-xs italic">
                No data to display
              </div>
            )}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2">
            {categoryData.map((d, i) => (
              <div key={d.name} className="flex items-center gap-2 text-[10px] font-bold text-gray-500">
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }}></div>
                {d.name} ({d.value})
              </div>
            ))}
          </div>
        </div>
      </div>

      {user.role === 'admin' && pendingItems.length > 0 && (
        <div className="mb-12">
          <h2 className="text-xl font-bold text-navy-dark mb-6 flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-yellow-500" /> 
            Pending Verifications ({pendingItems.length})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {pendingItems.map(item => (
              <ItemCard 
                key={item.id} 
                item={item} 
                user={user}
                isAdmin={true}
                onEdit={(id) => navigate(`/edit/${id}`)}
                onDelete={handleDelete}
                onMarkFound={handleMarkFound}
                onVerify={handleVerify}
              />
            ))}
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-gray-200 mb-8 overflow-x-auto">
        {user.role === 'admin' && (
          <button 
            onClick={() => setActiveTab("all")}
            className={`px-6 py-4 text-sm font-bold transition-all border-b-2 whitespace-nowrap ${activeTab === 'all' ? 'border-teal-primary text-teal-primary' : 'border-transparent text-gray-400 hover:text-navy-dark'}`}
          >
            All Campus Reports
          </button>
        )}
        <button 
          onClick={() => setActiveTab("mine")}
          className={`px-6 py-4 text-sm font-bold transition-all border-b-2 whitespace-nowrap ${activeTab === 'mine' ? 'border-teal-primary text-teal-primary' : 'border-transparent text-gray-400 hover:text-navy-dark'}`}
        >
          My Reports ({myItems.length})
        </button>
      </div>
      
      {displayItems.length === 0 ? (
        <div className="bg-white rounded-2xl border-2 border-dashed border-gray-200 p-12 text-center">
          <Package className="w-16 h-16 text-gray-200 mx-auto mb-4" />
          <h3 className="text-lg font-bold text-gray-400">No reports found in this section</h3>
          <p className="text-gray-400 mb-6">Start by reporting a lost or found item</p>
          <Link to="/report" className="btn-teal inline-flex items-center gap-2">
            <PlusCircle className="w-5 h-5" /> Create First Report
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {displayItems.map(item => (
            <ItemCard 
              key={item.id} 
              item={item} 
              user={user}
              isAdmin={user.role === 'admin'}
              onEdit={(id) => navigate(`/edit/${id}`)}
              onDelete={handleDelete}
              onMarkFound={handleMarkFound}
              onVerify={handleVerify}
            />
          ))}
        </div>
      )}
    </div>
  );
};

const ItemsListPage = ({ type, user }: { type: "lost" | "found", user: User | null }) => {
  const [items, setItems] = useState<Item[]>([]);
  const [filters, setFilters] = useState({
    keyword: "",
    category: "",
    sub_category: "",
    start_date: "",
    end_date: ""
  });
  const [showFilters, setShowFilters] = useState(false);

  const fetchItems = async () => {
    const params = new URLSearchParams({
      type,
      status: 'active',
      ...filters
    });
    const res = await fetch(`/api/items?${params.toString()}`);
    const data = await res.json();
    if (data.success) setItems(data.items);
  };

  useEffect(() => {
    fetchItems();
  }, [type, filters]);

  const handleMarkFound = async (id: number) => {
    if (!user) return alert("Please login to mark items as found");
    const res = await fetch(`/api/items/${id}/found`, { method: "POST" });
    if (res.ok) {
      alert("Thank you for helping! You've earned 50 karma points.");
      fetchItems();
    }
  };

  const categories = ["Money", "Gold", "Things", "Electronics", "Documents"];
  const subCategories: { [key: string]: string[] } = {
    "Money": ["Cash", "Wallet", "Card"],
    "Gold": ["Ring", "Necklace", "Earrings", "Bracelet"],
    "Things": ["Books", "Bottles", "Bags", "Keys", "Clothing", "Accessories"],
    "Electronics": ["Phones", "Laptops", "Headphones", "Chargers", "Watches", "Calculators"],
    "Documents": ["ID Card", "Passport", "License", "Certificate"]
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-bold text-navy-dark capitalize">{type} Items</h1>
          <p className="text-gray-500 mt-1">Browse verified {type} items on campus</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
          <div className="relative flex-grow md:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input 
              type="text" 
              placeholder="Search items..."
              className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 focus:border-teal-primary outline-none transition-all"
              value={filters.keyword}
              onChange={(e) => setFilters({...filters, keyword: e.target.value})}
            />
          </div>
          <button 
            onClick={() => setShowFilters(!showFilters)}
            className={`px-4 py-3 rounded-xl border font-bold flex items-center gap-2 transition-all ${showFilters ? 'bg-navy-dark text-white border-navy-dark' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'}`}
          >
            <Menu className="w-5 h-5" /> Filters
          </button>
        </div>
      </div>

      <AnimatePresence>
        {showFilters && (
          <motion.div 
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="bg-white rounded-2xl border border-gray-100 p-6 mb-8 shadow-sm overflow-hidden"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Category</label>
                <select 
                  className="w-full px-4 py-2 rounded-lg border border-gray-100 outline-none focus:border-teal-primary"
                  value={filters.category}
                  onChange={(e) => setFilters({...filters, category: e.target.value, sub_category: ""})}
                >
                  <option value="">All Categories</option>
                  {categories.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Sub-Category</label>
                <select 
                  className="w-full px-4 py-2 rounded-lg border border-gray-100 outline-none focus:border-teal-primary disabled:opacity-50"
                  value={filters.sub_category}
                  disabled={!filters.category}
                  onChange={(e) => setFilters({...filters, sub_category: e.target.value})}
                >
                  <option value="">All Sub-Categories</option>
                  {filters.category && subCategories[filters.category]?.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">From Date</label>
                <input 
                  type="date" 
                  className="w-full px-4 py-2 rounded-lg border border-gray-100 outline-none focus:border-teal-primary"
                  value={filters.start_date}
                  onChange={(e) => setFilters({...filters, start_date: e.target.value})}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">To Date</label>
                <input 
                  type="date" 
                  className="w-full px-4 py-2 rounded-lg border border-gray-100 outline-none focus:border-teal-primary"
                  value={filters.end_date}
                  onChange={(e) => setFilters({...filters, end_date: e.target.value})}
                />
              </div>
            </div>
            <div className="mt-6 flex justify-end">
              <button 
                onClick={() => setFilters({ keyword: "", category: "", sub_category: "", start_date: "", end_date: "" })}
                className="text-sm font-bold text-red-500 hover:underline"
              >
                Reset All Filters
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {items.length === 0 ? (
        <div className="text-center py-20">
          <Search className="w-16 h-16 text-gray-200 mx-auto mb-4" />
          <p className="text-gray-400 text-lg">No {type} items matching your search</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {items.map(item => (
            <ItemCard 
              key={item.id} 
              item={item} 
              user={user}
              onMarkFound={type === 'lost' ? handleMarkFound : undefined}
            />
          ))}
        </div>
      )}
    </div>
  );
};

const LocationPicker = ({ onLocationSelect, initialPos }: { onLocationSelect: (lat: number, lng: number) => void, initialPos?: [number, number] }) => {
  const [position, setPosition] = useState<[number, number] | null>(initialPos || null);

  const MapEvents = () => {
    useMapEvents({
      click(e) {
        setPosition([e.latlng.lat, e.latlng.lng]);
        onLocationSelect(e.latlng.lat, e.latlng.lng);
      },
    });
    return null;
  };

  return (
    <div className="h-64 rounded-xl overflow-hidden border border-gray-200 mt-2">
      <MapContainer center={initialPos || [17.2085, 78.5875]} zoom={17} scrollWheelZoom={false} style={{ height: '100%', width: '100%' }}>
        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <MapEvents />
        {position && <Marker position={position} />}
      </MapContainer>
    </div>
  );
};

const ReportForm = ({ editId }: { editId?: number }) => {
  const [formData, setFormData] = useState({
    item_name: "",
    category: "Things",
    sub_category: "",
    location: "",
    date: new Date().toISOString().split('T')[0],
    type: "lost",
    lat: 17.2085,
    lng: 78.5875,
    description: ""
  });
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const subCategories: { [key: string]: string[] } = {
    "Money": ["Cash", "Wallet", "Card"],
    "Gold": ["Ring", "Necklace", "Earrings", "Bracelet"],
    "Things": ["Books", "Bottles", "Bags", "Keys", "Clothing", "Accessories"],
    "Electronics": ["Phones", "Laptops", "Headphones", "Chargers", "Watches", "Calculators"],
    "Documents": ["ID Card", "Passport", "License", "Certificate"]
  };

  useEffect(() => {
    if (editId) {
      fetch(`/api/items/${editId}`)
        .then(res => res.json())
        .then(data => {
          if (data.success) {
            setFormData({
              item_name: data.item.item_name,
              category: data.item.category,
              sub_category: data.item.sub_category || "",
              location: data.item.location,
              date: data.item.date,
              type: data.item.type,
              lat: data.item.lat || 17.2085,
              lng: data.item.lng || 78.5875,
              description: data.item.description || ""
            });
            if (data.item.photo) setPreview(data.item.photo);
          }
        });
    }
  }, [editId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const body = new FormData();
    Object.entries(formData).forEach(([key, value]) => body.append(key, value.toString()));
    if (photo) body.append("photo", photo);

    const url = editId ? `/api/items/${editId}` : "/api/items";
    const method = editId ? "PUT" : "POST";

    const res = await fetch(url, { method, body });
    if (res.ok) navigate("/");
    setLoading(false);
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden"
      >
        <div className="bg-navy-dark p-6 text-white">
          <h2 className="text-2xl font-bold">{editId ? 'Edit Report' : 'Report New Item'}</h2>
          <p className="text-gray-400 text-sm mt-1">Provide accurate details to help with smart matching</p>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="md:col-span-2">
              <label className="block text-sm font-bold text-gray-700 mb-2">Item Name</label>
              <input 
                type="text" 
                required 
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-teal-primary outline-none transition-all"
                placeholder="e.g. Blue Water Bottle, iPhone 13"
                value={formData.item_name}
                onChange={(e) => setFormData({...formData, item_name: e.target.value})}
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-bold text-gray-700 mb-2">Description</label>
              <textarea 
                required
                maxLength={500}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-teal-primary outline-none transition-all min-h-[100px]"
                placeholder="Describe the item — color, brand, any distinguishing features..."
                value={formData.description}
                onChange={(e) => setFormData({...formData, description: e.target.value})}
              />
              <p className="text-[10px] text-gray-400 mt-1 text-right">{formData.description.length}/500</p>
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Category</label>
              <select 
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-teal-primary outline-none transition-all"
                value={formData.category}
                onChange={(e) => setFormData({...formData, category: e.target.value, sub_category: ""})}
              >
                <option>Money</option>
                <option>Gold</option>
                <option>Things</option>
                <option>Electronics</option>
                <option>Documents</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Sub-Category</label>
              <select 
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-teal-primary outline-none transition-all"
                value={formData.sub_category}
                onChange={(e) => setFormData({...formData, sub_category: e.target.value})}
              >
                <option value="">Select Sub-Category</option>
                {subCategories[formData.category]?.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Report Type</label>
              <div className="flex gap-4">
                <button 
                  type="button"
                  onClick={() => setFormData({...formData, type: 'lost'})}
                  className={`flex-1 py-3 rounded-xl border-2 font-bold transition-all ${formData.type === 'lost' ? 'border-red-500 bg-red-50 text-red-600' : 'border-gray-100 text-gray-400'}`}
                >
                  LOST
                </button>
                <button 
                  type="button"
                  onClick={() => setFormData({...formData, type: 'found'})}
                  className={`flex-1 py-3 rounded-xl border-2 font-bold transition-all ${formData.type === 'found' ? 'border-green-500 bg-green-50 text-green-600' : 'border-gray-100 text-gray-400'}`}
                >
                  FOUND
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Location</label>
              <div className="relative">
                <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input 
                  type="text" 
                  required 
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 focus:border-teal-primary outline-none transition-all"
                  placeholder="e.g. Library 2nd Floor"
                  value={formData.location}
                  onChange={(e) => setFormData({...formData, location: e.target.value})}
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Date</label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input 
                  type="date" 
                  required 
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 focus:border-teal-primary outline-none transition-all"
                  value={formData.date}
                  onChange={(e) => setFormData({...formData, date: e.target.value})}
                />
              </div>
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-bold text-gray-700 mb-2 flex items-center gap-2">
                <MapIcon className="w-4 h-4 text-teal-primary" /> Select Location on Map
              </label>
              <p className="text-xs text-gray-500 mb-2">Click on the map to mark where the item was lost/found.</p>
              <LocationPicker 
                onLocationSelect={(lat, lng) => setFormData({...formData, lat, lng})} 
                initialPos={editId ? [formData.lat, formData.lng] : undefined}
              />
              <div className="grid grid-cols-2 gap-4 mt-4">
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1 uppercase tracking-widest">Latitude</label>
                  <input 
                    type="number" 
                    step="any"
                    required 
                    readOnly
                    className="w-full px-4 py-2 rounded-lg border border-gray-100 bg-gray-50 text-gray-500 outline-none"
                    value={formData.lat}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1 uppercase tracking-widest">Longitude</label>
                  <input 
                    type="number" 
                    step="any"
                    required 
                    readOnly
                    className="w-full px-4 py-2 rounded-lg border border-gray-100 bg-gray-50 text-gray-500 outline-none"
                    value={formData.lng}
                  />
                </div>
              </div>
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-bold text-gray-700 mb-2">Item Photo</label>
              <div className="flex items-center gap-6">
                <div className="w-32 h-32 bg-gray-100 rounded-2xl overflow-hidden border-2 border-dashed border-gray-300 flex items-center justify-center relative">
                  {preview ? (
                    <img src={preview} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  ) : (
                    <PlusCircle className="w-8 h-8 text-gray-300" />
                  )}
                  <input 
                    type="file" 
                    accept="image/*"
                    className="absolute inset-0 opacity-0 cursor-pointer"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        setPhoto(file);
                        setPreview(URL.createObjectURL(file));
                      }
                    }}
                  />
                </div>
                <div className="text-sm text-gray-500">
                  <p className="font-bold text-navy-dark">Upload a clear photo</p>
                  <p>Helps our smart system match items faster.</p>
                  <p>Max file size: 5MB</p>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-6 flex gap-4">
            <button 
              type="button" 
              onClick={() => navigate(-1)}
              className="flex-1 px-6 py-4 rounded-xl border border-gray-200 font-bold text-gray-600 hover:bg-gray-50 transition-all"
            >
              Cancel
            </button>
            <button 
              type="submit" 
              disabled={loading}
              className="flex-[2] btn-teal py-4 text-lg shadow-lg shadow-teal-500/20 disabled:opacity-50"
            >
              {loading ? 'Processing...' : (editId ? 'Update Report' : 'Submit Report')}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};

const ForgotPassword = () => {
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [resetCode, setResetCode] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const navigate = useNavigate();

  const handleRequestToken = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const data = await res.json();
    if (data.success) {
      if (data.token) {
        setResetCode(data.token);
      }
      setStep(2);
    } else {
      setError(data.error);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (newPassword !== confirmPassword) {
      return setError("Passwords do not match");
    }
    const res = await fetch("/api/reset-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, token, newPassword }),
    });
    const data = await res.json();
    if (data.success) {
      setMessage("Password reset successful! Redirecting to login...");
      setTimeout(() => navigate("/login"), 3000);
    } else {
      setError(data.error);
    }
  };

  return (
    <div className="min-h-[calc(100vh-64px)] flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8 border border-gray-100"
      >
        <h2 className="text-3xl font-bold text-navy-dark text-center mb-4">Reset Password</h2>
        
        {message ? (
          <div className="bg-teal-50 text-teal-700 p-4 rounded-xl text-sm border border-teal-100 flex items-center gap-3">
            <CheckCircle className="w-5 h-5" /> {message}
          </div>
        ) : (
          <>
            {error && (
              <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm mb-6 flex items-center gap-2">
                <AlertCircle className="w-4 h-4" /> {error}
              </div>
            )}

            {step === 1 ? (
              <form onSubmit={handleRequestToken} className="space-y-4">
                <p className="text-gray-500 text-center mb-4">Enter your email to receive a reset code</p>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">Email Address</label>
                  <input 
                    type="email" 
                    required 
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-teal-primary outline-none transition-all"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <button type="submit" className="w-full btn-teal py-4 text-lg">Get Reset Code</button>
              </form>
            ) : (
              <form onSubmit={handleResetPassword} className="space-y-4">
                {resetCode && (
                  <div className="bg-yellow-50 border border-yellow-100 p-4 rounded-xl mb-4">
                    <p className="text-sm text-yellow-800 font-bold text-center">
                      Your reset code is: <span className="text-xl tracking-widest">{resetCode}</span>
                    </p>
                    <p className="text-[10px] text-yellow-600 text-center mt-1">Use this on the next screen</p>
                  </div>
                )}
                <p className="text-gray-500 text-center mb-4">Enter the code and your new password</p>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">Reset Code</label>
                  <input 
                    type="text" 
                    required 
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-teal-primary outline-none transition-all"
                    value={token}
                    onChange={(e) => setToken(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">New Password</label>
                  <input 
                    type="password" 
                    required 
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-teal-primary outline-none transition-all"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">Confirm New Password</label>
                  <input 
                    type="password" 
                    required 
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-teal-primary outline-none transition-all"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                </div>
                <button type="submit" className="w-full btn-teal py-4 text-lg">Reset Password</button>
                <button type="button" onClick={() => setStep(1)} className="w-full text-sm text-gray-400 hover:text-navy-dark">Back to Step 1</button>
              </form>
            )}
          </>
        )}
        <div className="mt-6 text-center">
          <Link to="/login" className="text-teal-primary font-bold hover:underline">Back to Login</Link>
        </div>
      </motion.div>
    </div>
  );
};

const EditPage = () => {
  const { id } = useParams();
  return <ReportForm editId={parseInt(id!)} />;
};

// --- Main App ---

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/me")
      .then(res => res.json())
      .then(data => {
        if (data.success) setUser(data.user);
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    if (user) {
      const fetchNotifications = () => {
        fetch("/api/notifications")
          .then(res => res.json())
          .then(data => {
            if (data.success) setNotifications(data.notifications);
          });
      };
      fetchNotifications();
      const interval = setInterval(fetchNotifications, 10000); // Poll every 10s
      return () => clearInterval(interval);
    }
  }, [user]);

  const handleLogout = async () => {
    await fetch("/api/logout", { method: "POST" });
    setUser(null);
    setNotifications([]);
  };

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-navy-dark">
      <motion.div 
        animate={{ rotate: 360 }}
        transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
        className="w-12 h-12 border-4 border-teal-primary border-t-transparent rounded-full"
      />
    </div>
  );

  return (
    <Router>
      <Analytics />
      <div className="min-h-screen bg-gray-50 flex">
        <Sidebar user={user} onLogout={handleLogout} notifications={notifications} />
        
        <div className={`flex-grow flex flex-col ${user ? 'ml-64' : ''}`}>
          <Navbar user={user} notifications={notifications} />
          
          <main className="flex-grow">
            <Routes>
              <Route path="/login" element={!user ? <Login onLogin={setUser} /> : <Navigate to="/" />} />
              <Route path="/register" element={!user ? <Register /> : <Navigate to="/" />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              
              <Route path="/" element={user ? <Dashboard user={user} /> : <Navigate to="/login" />} />
              <Route path="/lost" element={user ? <ItemsListPage type="lost" user={user} /> : <Navigate to="/login" />} />
              <Route path="/found" element={user ? <ItemsListPage type="found" user={user} /> : <Navigate to="/login" />} />
              <Route path="/report" element={user ? <ReportForm /> : <Navigate to="/login" />} />
              <Route path="/edit/:id" element={user ? <EditPage /> : <Navigate to="/login" />} />
              <Route path="/map" element={user ? <CampusMap /> : <Navigate to="/login" />} />
              <Route path="/leaderboard" element={user ? <Leaderboard /> : <Navigate to="/login" />} />
            </Routes>
          </main>

          <footer className="bg-white border-t border-gray-200 py-8 mt-12">
            <div className="max-w-7xl mx-auto px-4 text-center">
              <div className="flex items-center justify-center space-x-2 mb-4">
                <Package className="w-5 h-5 text-teal-primary" />
                <span className="font-bold text-navy-dark">RECLAIM</span>
              </div>
              <p className="text-gray-400 text-sm">© 2026 Campus Lost & Found Smart System. All rights reserved.</p>
            </div>
          </footer>
        </div>
      </div>
    </Router>
  );
}
