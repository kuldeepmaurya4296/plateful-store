'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/features/auth/context/AuthContext';
import { useRealtimeSSE } from '@/hooks/useRealtimeSSE';
import { validateTableTransition } from './tableStateMachine';
import {
  Restaurant,
  MenuItem,
  Table,
  Order,
  Bill,
  Expense,
  ForecastItem,
  Booking,
  Review,
  Story,
  Post,
  Message,
  Counter,
  Visit,
  Notification,
  TableStatus,
  ActiveSession,
  User
} from './types';

interface AppContextType {
  restaurants: Restaurant[];
  menuItems: MenuItem[];
  tables: Table[];
  orders: Order[];
  bills: Bill[];
  expenses: Expense[];
  forecast: ForecastItem[];
  bookings: Booking[];
  reviews: Review[];
  stories: Story[];
  posts: Post[];
  messages: Message[];
  counters: Counter[];
  visits: Visit[];
  notifications: Notification[];
  users: User[];

  addOrder: (order: Order) => void;
  updateOrderStatus: (orderId: string, status: Order['status']) => void;
  updateTableStatus: (tableId: string, status: TableStatus, activeSession?: ActiveSession | null) => boolean;
  settleTableBill: (tableId: string, paymentMode: string, settledBy: string, slipPhoto?: string) => Promise<Bill | null>;
  addExpense: (expense: Expense) => void;
  markForecastPurchased: (forecastId: string) => void;
  addBookingRequest: (booking: Booking) => void;
  updateBookingStatus: (bookingId: string, status: 'confirmed' | 'declined', tableNumber?: number) => void;
  addReview: (review: Review) => void;
  addPost: (post: Post) => void;
  likePost: (postId: string) => void;
  commentOnPost: (postId: string, commentText: string) => void;
  addStory: (story: Story) => void;
  toggleStoryPermanent: (storyId: string) => void;
  sendMessage: (restaurantId: string, userId: string, sender: 'customer' | 'restaurant', text: string) => void;
  triggerVisitPayment: (tableId: string, customerPhone?: string) => void;
  addMenuItem: (item: MenuItem) => void;
  updateMenuItem: (itemId: string, updatedFields: Partial<MenuItem>) => void;
  deleteMenuItem: (itemId: string) => void;
  addTable: (table: Table) => void;
  updateTenantSubscription: (restaurantId: string, plan: Restaurant['subscriptionPlan']) => void;
  toggleTenantStatus: (restaurantId: string) => void;
  addTenantRestaurant: (restaurant: Restaurant) => void;

  addNotification: (notification: Notification) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  toggleUserBan: (userId: string) => void;
  respondToReview: (reviewId: string, responseText: string) => void;
  followRestaurant: (userId: string, restaurantId: string) => void;
  unfollowRestaurant: (userId: string, restaurantId: string) => void;
  updateUserProfile: (userId: string, fields: Partial<User>) => void;
  resetAllData: () => Promise<void>;
  refreshData: () => Promise<void>;

  isCreatePostOpen: boolean;
  setCreatePostOpen: (open: boolean) => void;
  activeDetailedPostId: string | null;
  setActiveDetailedPostId: (postId: string | null) => void;
  isLoading: boolean;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const safeJson = (r: Response) => (r.ok ? r.json() : []);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [tables, setTables] = useState<Table[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [bills, setBills] = useState<Bill[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [forecast, setForecast] = useState<ForecastItem[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [stories, setStories] = useState<Story[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [counters, setCounters] = useState<Counter[]>([]);
  const [visits, setVisits] = useState<Visit[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const [isCreatePostOpen, setCreatePostOpen] = useState(false);
  const [activeDetailedPostId, setActiveDetailedPostId] = useState<string | null>(null);

  const { user } = useAuth();
  const activeRestaurantId = user?.restaurantId || 'r1';

  const loadScopedData = useCallback(async (currentUser: typeof user) => {
    try {
      const publicPromises = Promise.all([
        fetch('/api/restaurants').then(safeJson),
        fetch('/api/menu-items').then(safeJson),
        fetch('/api/tables').then(safeJson),
        fetch('/api/reviews').then(safeJson),
        fetch('/api/stories').then(safeJson),
        fetch('/api/posts').then(safeJson),
        fetch('/api/counters').then(safeJson)
      ]);

      const [
        resRestaurants,
        resMenuItems,
        resTables,
        resReviews,
        resStories,
        resPosts,
        resCounters
      ] = await publicPromises;

      setRestaurants(Array.isArray(resRestaurants) ? resRestaurants : []);
      setMenuItems(Array.isArray(resMenuItems) ? resMenuItems : []);
      setTables(Array.isArray(resTables) ? resTables : []);
      setReviews(Array.isArray(resReviews) ? resReviews : []);
      setStories(Array.isArray(resStories) ? resStories : []);
      setPosts(Array.isArray(resPosts) ? resPosts : []);
      setCounters(Array.isArray(resCounters) ? resCounters : []);

      if (currentUser) {
        const isManagement = ['owner', 'manager', 'superadmin', 'head_chef'].includes(currentUser.role);
        const isUserAdmin = ['owner', 'manager', 'superadmin'].includes(currentUser.role);

        const [
          resOrders,
          resBills,
          resBookings,
          resMessages,
          resVisits,
          resNotifications,
          resExpenses,
          resForecast,
          resUsers
        ] = await Promise.all([
          fetch('/api/orders').then(safeJson),
          fetch('/api/bills').then(safeJson),
          fetch('/api/bookings').then(safeJson),
          fetch('/api/messages').then(safeJson),
          fetch('/api/visits').then(safeJson),
          fetch('/api/notifications').then(safeJson),
          isManagement ? fetch('/api/expenses').then(safeJson) : Promise.resolve([]),
          isManagement ? fetch('/api/forecast').then(safeJson) : Promise.resolve([]),
          isUserAdmin ? fetch('/api/users').then(safeJson) : Promise.resolve([])
        ]);

        setOrders(Array.isArray(resOrders) ? resOrders : []);
        setBills(Array.isArray(resBills) ? resBills : []);
        setBookings(Array.isArray(resBookings) ? resBookings : []);
        setMessages(Array.isArray(resMessages) ? resMessages : []);
        setVisits(Array.isArray(resVisits) ? resVisits : []);
        setNotifications(Array.isArray(resNotifications) ? resNotifications : []);
        setExpenses(Array.isArray(resExpenses) ? resExpenses : []);
        setForecast(Array.isArray(resForecast) ? resForecast : []);
        setUsers(Array.isArray(resUsers) ? resUsers : []);
      }
    } catch (error) {
      console.error('Error loading data from MongoDB API backend:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const refreshData = useCallback(async () => {
    setIsLoading(true);
    await loadScopedData(user);
  }, [loadScopedData, user]);

  useRealtimeSSE({
    restaurantId: activeRestaurantId,
    enabled: Boolean(user),
    onNewOrder: (data: Record<string, unknown>) => {
      const newOrderData = data as unknown as Order;
      setOrders(prev => {
        if (prev.some(o => o.id === newOrderData.id)) return prev;
        return [newOrderData, ...prev];
      });
    },
    onTableUpdate: (data: Record<string, unknown>) => {
      const tableData = data as unknown as Partial<Table> & { id: string };
      setTables(prev => prev.map(t => (t.id === tableData.id ? { ...t, ...tableData } : t)));
    },
    onOrderStatus: (data: Record<string, unknown>) => {
      const orderData = data as unknown as Partial<Order> & { id: string };
      setOrders(prev => prev.map(o => (o.id === orderData.id ? { ...o, ...orderData } : o)));
    },
    onNotification: (data: Record<string, unknown>) => {
      const notifData = data as unknown as Notification;
      setNotifications(prev => [notifData, ...prev]);
    },
    onBookingUpdate: (data: Record<string, unknown>) => {
      const bookingData = data as unknown as Partial<Booking> & { id: string };
      setBookings(prev => prev.map(b => (b.id === bookingData.id ? { ...b, ...bookingData } : b)));
    }
  });

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) {
        loadScopedData(user);
      }
    });
    return () => {
      active = false;
    };
  }, [loadScopedData, user]);

  const resetAllData = async () => {
    try {
      await fetch('/api/seed', { method: 'POST' });
      await refreshData();
    } catch (e) {
      console.error('Error resetting database:', e);
    }
  };

  const addOrder = async (order: Order) => {
    setOrders(prev => [order, ...prev]);
    await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(order)
    });
  };

  const updateOrderStatus = async (orderId: string, status: Order['status']) => {
    setOrders(prev => prev.map(o => (o.id === orderId ? { ...o, status } : o)));
    await fetch(`/api/orders/${orderId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status })
    });
  };

  const updateTableStatus = (tableId: string, status: TableStatus, activeSession?: ActiveSession | null): boolean => {
    let success = false;
    setTables(prev => {
      const targetTable = prev.find(t => t.id === tableId);
      if (!targetTable) return prev;

      const { isValid, errorMessage } = validateTableTransition(targetTable.status, status);
      if (!isValid) {
        console.warn(errorMessage);
        return prev;
      }

      success = true;
      return prev.map(t => {
        if (t.id === tableId) {
          return {
            ...t,
            status,
            activeSession: status === 'available' ? null : activeSession !== undefined ? activeSession : t.activeSession
          };
        }
        return t;
      });
    });

    if (success) {
      fetch(`/api/tables/${tableId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, activeSession })
      }).catch(err => console.error('Error updating table status:', err));
    }

    return success;
  };

  const settleTableBill = async (tableId: string, paymentMode: string, settledBy: string, slipPhoto?: string): Promise<Bill | null> => {
    try {
      const res = await fetch('/api/bills', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tableId, paymentMode, settledBy, slipPhoto })
      });
      if (res.ok) {
        const newBill = await res.json();
        setBills(prev => [newBill, ...prev]);
        setTables(prev => prev.map(t => (t.id === tableId ? { ...t, status: 'available', activeSession: null } : t)));
        return newBill;
      }
    } catch (e) {
      console.error('Error settling bill:', e);
    }
    return null;
  };

  const addExpense = async (expense: Expense) => {
    setExpenses(prev => [expense, ...prev]);
    await fetch('/api/expenses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(expense)
    });
  };

  const markForecastPurchased = async (forecastId: string) => {
    setForecast(prev => prev.map(f => (f.id === forecastId ? { ...f, isPurchased: true } : f)));
    await fetch(`/api/forecast/${forecastId}/purchase`, { method: 'PATCH' });
    fetch('/api/expenses').then(safeJson).then(data => {
      if (Array.isArray(data)) setExpenses(data);
    });
  };

  const addBookingRequest = async (booking: Booking) => {
    setBookings(prev => [booking, ...prev]);
    await fetch('/api/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(booking)
    });
  };

  const updateBookingStatus = async (bookingId: string, status: 'confirmed' | 'declined', tableNumber?: number) => {
    setBookings(prev => prev.map(b => (b.id === bookingId ? { ...b, status, tableNumber } : b)));
    await fetch(`/api/bookings/${bookingId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, tableNumber })
    });
  };

  const addReview = async (review: Review) => {
    setReviews(prev => [review, ...prev]);
    await fetch('/api/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(review)
    });
  };

  const addPost = async (post: Post) => {
    setPosts(prev => [post, ...prev]);
    await fetch('/api/posts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(post)
    });
  };

  const likePost = async (postId: string) => {
    setPosts(prev => prev.map(p => (p.id === postId ? { ...p, likesCount: p.likesCount + 1 } : p)));
    await fetch(`/api/posts/${postId}/like`, { method: 'PATCH' });
  };

  const commentOnPost = async (postId: string, commentText: string) => {
    setPosts(prev => prev.map(p => (p.id === postId ? { ...p, commentsCount: p.commentsCount + 1 } : p)));
    await fetch(`/api/posts/${postId}/comment`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: commentText, userName: user?.name || 'Guest' })
    });
  };

  const addStory = async (story: Story) => {
    setStories(prev => [story, ...prev]);
    await fetch('/api/stories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(story)
    });
  };

  const toggleStoryPermanent = async (storyId: string) => {
    setStories(prev => prev.map(s => (s.id === storyId ? { ...s, isPermanent: !s.isPermanent } : s)));
    await fetch(`/api/stories/${storyId}`, { method: 'PATCH' });
  };

  const sendMessage = async (restaurantId: string, userId: string, sender: 'customer' | 'restaurant', text: string) => {
    const newMsg: Message = {
      id: `msg_${Date.now()}`,
      restaurantId,
      userId,
      sender,
      text,
      createdAt: new Date().toISOString()
    };
    setMessages(prev => [...prev, newMsg]);
    await fetch('/api/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newMsg)
    });
  };

  const triggerVisitPayment = (tableId: string) => {
    updateTableStatus(tableId, 'billing');
  };

  const addMenuItem = async (item: MenuItem) => {
    setMenuItems(prev => [...prev, item]);
    await fetch('/api/menu-items', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item)
    });
  };

  const updateMenuItem = async (itemId: string, updatedFields: Partial<MenuItem>) => {
    setMenuItems(prev => prev.map(m => (m.id === itemId ? { ...m, ...updatedFields } : m)));
    await fetch(`/api/menu-items/${itemId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updatedFields)
    });
  };

  const deleteMenuItem = async (itemId: string) => {
    setMenuItems(prev => prev.filter(m => m.id !== itemId));
    await fetch(`/api/menu-items/${itemId}`, { method: 'DELETE' });
  };

  const addTable = async (table: Table) => {
    setTables(prev => [...prev, table]);
    await fetch('/api/tables', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(table)
    });
  };

  const updateTenantSubscription = async (restaurantId: string, plan: Restaurant['subscriptionPlan']) => {
    setRestaurants(prev => prev.map(r => (r.id === restaurantId ? { ...r, subscriptionPlan: plan } : r)));
    await fetch(`/api/restaurants/${restaurantId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ subscriptionPlan: plan })
    });
  };

  const toggleTenantStatus = async (restaurantId: string) => {
    const target = restaurants.find(r => r.id === restaurantId);
    if (!target) return;
    const newStatus = target.subscriptionStatus === 'Active' ? 'Suspended' : 'Active';
    setRestaurants(prev => prev.map(r => (r.id === restaurantId ? { ...r, subscriptionStatus: newStatus } : r)));
    await fetch(`/api/restaurants/${restaurantId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ subscriptionStatus: newStatus })
    });
  };

  const addTenantRestaurant = async (restaurant: Restaurant) => {
    setRestaurants(prev => [...prev, restaurant]);
    await fetch('/api/restaurants', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(restaurant)
    });
  };

  const addNotification = async (notification: Notification) => {
    setNotifications(prev => [notification, ...prev]);
    await fetch('/api/notifications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(notification)
    });
  };

  const markNotificationRead = async (id: string) => {
    setNotifications(prev => prev.map(n => (n.id === id ? { ...n, isRead: true } : n)));
    await fetch(`/api/notifications/${id}/read`, { method: 'PATCH' });
  };

  const markAllNotificationsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
  };

  const toggleUserBan = async (userId: string) => {
    setUsers(prev => prev.map(u => (u.id === userId ? { ...u, isBanned: !u.isBanned } : u)));
    await fetch(`/api/users/${userId}/ban`, { method: 'PATCH' });
  };

  const respondToReview = async (reviewId: string, responseText: string) => {
    setReviews(prev => prev.map(r => (r.id === reviewId ? { ...r, ownerResponse: responseText } : r)));
    await fetch(`/api/reviews/${reviewId}/respond`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ responseText })
    });
  };

  const followRestaurant = (userId: string, restaurantId: string) => {
    setUsers(prev =>
      prev.map(u => {
        if (u.id === userId) {
          const followed = u.followedRestaurants || [];
          if (!followed.includes(restaurantId)) {
            return { ...u, followedRestaurants: [...followed, restaurantId] };
          }
        }
        return u;
      })
    );
  };

  const unfollowRestaurant = (userId: string, restaurantId: string) => {
    setUsers(prev =>
      prev.map(u => {
        if (u.id === userId) {
          const followed = u.followedRestaurants || [];
          return { ...u, followedRestaurants: followed.filter(id => id !== restaurantId) };
        }
        return u;
      })
    );
  };

  const updateUserProfile = async (userId: string, fields: Partial<User>) => {
    setUsers(prev => prev.map(u => (u.id === userId ? { ...u, ...fields } : u)));
    await fetch(`/api/users/${userId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(fields)
    });
  };

  return (
    <AppContext.Provider
      value={{
        restaurants,
        menuItems,
        tables,
        orders,
        bills,
        expenses,
        forecast,
        bookings,
        reviews,
        stories,
        posts,
        messages,
        counters,
        visits,
        notifications,
        users,

        addOrder,
        updateOrderStatus,
        updateTableStatus,
        settleTableBill,
        addExpense,
        markForecastPurchased,
        addBookingRequest,
        updateBookingStatus,
        addReview,
        addPost,
        likePost,
        commentOnPost,
        addStory,
        toggleStoryPermanent,
        sendMessage,
        triggerVisitPayment,
        addMenuItem,
        updateMenuItem,
        deleteMenuItem,
        addTable,
        updateTenantSubscription,
        toggleTenantStatus,
        addTenantRestaurant,

        addNotification,
        markNotificationRead,
        markAllNotificationsRead,
        toggleUserBan,
        respondToReview,
        followRestaurant,
        unfollowRestaurant,
        updateUserProfile,
        resetAllData,
        refreshData,

        isCreatePostOpen,
        setCreatePostOpen,
        activeDetailedPostId,
        setActiveDetailedPostId,
        isLoading
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
