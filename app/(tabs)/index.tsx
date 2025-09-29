import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { collection, getDocs, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import {
    Alert,
    Image,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import AuthWrapper from '../../components/AuthWrapper';
import ProductModal from '../../components/ProductModal';
import { useAuth } from '../../contexts/AuthContext';
import { useCart } from '../../contexts/CartContext';
import { db } from '../../firebaseConfig';
import { Shoe } from '../../types';

export default function HomeScreen() {
  const [shoes, setShoes] = useState<Shoe[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedShoe, setSelectedShoe] = useState<Shoe | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const { user } = useAuth();
  const { cartCount, refreshCart } = useCart();

  const categories = [
    { id: 'all', name: 'All', icon: '👟' },
    { id: 'sneakers', name: 'Sneakers', icon: '👟' },
    { id: 'heels', name: 'Heels', icon: '👠' },
    { id: 'boots', name: 'Boots', icon: '🥾' },
    { id: 'sandals', name: 'Sandals', icon: '👡' },
  ];

  const loadShoes = async () => {
    try {
      const shoesRef = collection(db, 'shoes');
      const q = query(shoesRef, orderBy('createdAt', 'desc'), limit(20));
      const querySnapshot = await getDocs(q);
      const shoesData = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate() || new Date(),
        updatedAt: doc.data().updatedAt?.toDate() || new Date(),
      })) as Shoe[];
      setShoes(shoesData);
    } catch (error) {
      console.error('Error loading shoes:', error);
      Alert.alert('Error', 'Failed to load shoes');
    }
  };

  // Real-time listener for shoes
  useEffect(() => {
    const shoesRef = collection(db, 'shoes');
    const q = query(shoesRef, orderBy('createdAt', 'desc'), limit(20));

    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      try {
        const shoesData = querySnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
          createdAt: doc.data().createdAt?.toDate() || new Date(),
          updatedAt: doc.data().updatedAt?.toDate() || new Date(),
        })) as Shoe[];
        setShoes(shoesData);
      } catch (error) {
        console.error('Error processing shoes snapshot:', error);
      } finally {
        setRefreshing(false);
      }
    }, (error) => {
      console.error('Error with shoes listener:', error);
      setRefreshing(false);
    });

    return () => unsubscribe();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([loadShoes(), refreshCart()]);
    setRefreshing(false);
  };

  const handleShoePress = (shoe: Shoe) => {
    setSelectedShoe(shoe);
    setModalVisible(true);
  };

  const closeModal = () => {
    setModalVisible(false);
    setSelectedShoe(null);
  };

  const filteredShoes = shoes.filter(shoe => {
    const matchesSearch = shoe.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         shoe.brand.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || shoe.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const renderShoeCard = (shoe: Shoe, isFeatured: boolean = false) => (
    <TouchableOpacity
      key={shoe.id}
      style={[styles.shoeCard, isFeatured && styles.featuredShoeCard]}
      onPress={() => handleShoePress(shoe)}
    >
      <Image source={{ uri: shoe.images[0] }} style={[styles.shoeImage, isFeatured && styles.featuredShoeImage]} />
      {shoe.featured && (
        <View style={styles.featuredBadge}>
          <Text style={styles.featuredText}>Featured</Text>
        </View>
      )}
      <View style={styles.shoeInfo}>
        <Text style={styles.shoeBrand}>{shoe.brand}</Text>
        <Text style={styles.shoeName} numberOfLines={2}>{shoe.name}</Text>
        <View style={styles.priceContainer}>
          <Text style={styles.price}>₱{shoe.price}</Text>
          {shoe.originalPrice && shoe.originalPrice > shoe.price && (
            <Text style={styles.originalPrice}>₱{shoe.originalPrice}</Text>
          )}
        </View>
        <View style={styles.ratingContainer}>
          <Ionicons name="star" size={12} color="#F59E0B" />
          <Text style={styles.rating}>{shoe.rating.toFixed(1)}</Text>
          <Text style={styles.reviewCount}>({shoe.reviewCount})</Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <AuthWrapper>
      <ScrollView
        style={styles.container}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Welcome back!</Text>
            <Text style={styles.userName}>{user?.displayName}</Text>
          </View>
          <View style={styles.headerActions}>
            <TouchableOpacity
              style={styles.cartButton}
              onPress={() => router.push('/(tabs)/cart')}
            >
              <Ionicons name="cart" size={24} color="#FFFFFF" />
              {cartCount > 0 && (
                <View style={styles.cartBadge}>
                  <Text style={styles.cartBadgeText}>{cartCount}</Text>
                </View>
              )}
            </TouchableOpacity>
            <TouchableOpacity style={styles.notificationButton}>
              <Ionicons name="notifications" size={24} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <TextInput
            style={styles.searchInput}
            placeholder="Search for shoes..."
            placeholderTextColor="#9CA3AF"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        {/* Categories */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.categoriesContainer}
        >
          {categories.map((category) => (
            <TouchableOpacity
              key={category.id}
              style={[
                styles.categoryButton,
                selectedCategory === category.id && styles.selectedCategoryButton
              ]}
              onPress={() => setSelectedCategory(category.id)}
            >
              <Text style={styles.categoryIcon}>{category.icon}</Text>
              <Text style={[
                styles.categoryText,
                selectedCategory === category.id && styles.selectedCategoryText
              ]}>
                {category.name}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Featured Section */}
        <View style={styles.featuredSection}>
          <Text style={styles.sectionTitle}>Featured Shoes</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.featuredScroll}
          >
            {filteredShoes.slice(0, 5).map((shoe) => renderShoeCard(shoe, true))}
          </ScrollView>
        </View>

        {/* All Shoes */}
        <View style={styles.allShoesSection}>
          <Text style={styles.sectionTitle}>All Shoes</Text>
          <View style={styles.shoesGrid}>
            {filteredShoes.map((shoe) => renderShoeCard(shoe, false))}
          </View>
        </View>
      </ScrollView>

      {/* Product Modal */}
      <ProductModal
        visible={modalVisible}
        onClose={closeModal}
        shoe={selectedShoe}
      />
    </AuthWrapper>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#1E3A8A',
    paddingTop: 60,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  cartButton: {
    position: 'relative',
    padding: 8,
  },
  cartBadge: {
    position: 'absolute',
    top: 0,
    right: 0,
    backgroundColor: '#EF4444',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cartBadgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
  greeting: {
    fontSize: 16,
    color: '#E5E7EB',
  },
  userName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  notificationButton: {
    padding: 8,
  },
  searchContainer: {
    padding: 20,
    backgroundColor: '#FFFFFF',
  },
  searchInput: {
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  categoriesContainer: {
    paddingLeft: 20,
    marginBottom: 20,
  },
  categoryButton: {
    alignItems: 'center',
    padding: 12,
    marginRight: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    minWidth: 80,
  },
  selectedCategoryButton: {
    backgroundColor: '#3B82F6',
    borderColor: '#3B82F6',
  },
  categoryIcon: {
    fontSize: 24,
    marginBottom: 4,
  },
  categoryText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
  },
  selectedCategoryText: {
    color: '#FFFFFF',
  },
  featuredSection: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    marginLeft: 20,
    marginBottom: 16,
  },
  featuredScroll: {
    paddingLeft: 20,
  },
  allShoesSection: {
    flex: 1,
  },
  shoesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 20,
    justifyContent: 'space-between',
  },
  shoeCard: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    position: 'relative',
  },
  featuredShoeCard: {
    width: 160,
    marginRight: 16,
  },
  featuredBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#3B82F6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    zIndex: 1,
  },
  featuredText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: 'bold',
  },
  shoeImage: {
    width: '100%',
    height: 120,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    resizeMode: 'cover',
  },
  featuredShoeImage: {
    height: 140,
  },
  shoeInfo: {
    padding: 12,
  },
  shoeBrand: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  shoeName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
    marginVertical: 4,
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 4,
  },
  price: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#3B82F6',
  },
  originalPrice: {
    fontSize: 14,
    color: '#9CA3AF',
    textDecorationLine: 'line-through',
    marginLeft: 8,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rating: {
    fontSize: 12,
    color: '#F59E0B',
    fontWeight: '600',
    marginLeft: 4,
  },
  reviewCount: {
    fontSize: 12,
    color: '#6B7280',
    marginLeft: 4,
  },
});
