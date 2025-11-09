import { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, TouchableOpacity, Modal } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { TrendingUp, TrendingDown, BadgeDollarSign, Target, Calendar } from 'lucide-react-native';
import { supabase, Investment } from '@/lib/supabase';

export default function DashboardScreen() {
  const [loading, setLoading] = useState(true);
  const [investments, setInvestments] = useState<Investment[]>([]);
  const [investedStatusFilter, setInvestedStatusFilter] = useState<string>('All');
  const [interestStatusFilter, setInterestStatusFilter] = useState<string>('All');
  const [selectedMonths, setSelectedMonths] = useState<number[]>([]);
  const [selectedYears, setSelectedYears] = useState<number[]>([]);
  const [yearModalVisible, setYearModalVisible] = useState(false);
  const [monthModalVisible, setMonthModalVisible] = useState(false);

  const filteredByMonth = investments.filter(i => {
    const monthMatch = selectedMonths.length === 0 || selectedMonths.includes(i.month);
    const yearMatch = selectedYears.length === 0 || selectedYears.includes(i.year);
    return monthMatch && yearMatch;
  });

  const stats = {
    totalInvested: filteredByMonth
      .filter(i => (i.investment || 0) > 0 && (investedStatusFilter === 'All' || i.status === investedStatusFilter))
      .reduce((sum, i) => sum + (i.investment || 0), 0),
    totalRefunded: filteredByMonth
      .filter(i => i.status === 'Refund' || i.status === 'End' || i.status === 'Capital')
      .reduce((sum, i) => sum + (i.refund || 0), 0),
    totalInterest: filteredByMonth
      .filter(i => interestStatusFilter === 'All' || i.status === interestStatusFilter)
      .reduce((sum, i) => sum + (i.interest || 0), 0),
    activeInvestments: new Set(
      filteredByMonth
        .filter(i => i.status === 'In Progress')
        .map(i => i.reference)
    ).size,
    expectedRefunds: filteredByMonth
      .filter(i => i.status === 'To Come')
      .reduce((sum, i) => sum + (i.refund || 0), 0),
  };

  const fetchStats = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('investments')
        .select('*');

      if (error) throw error;

      setInvestments(data || []);
    } catch (error) {
      console.error('Error fetching stats:', error);
      setInvestments([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchStats();
    }, [fetchStats])
  );

  const StatCard = ({ icon: Icon, title, value, color, suffix = ' ฿' }: any) => (
    <View style={styles.card}>
      <View style={[styles.iconContainer, { backgroundColor: color + '20' }]}>
        <Icon size={24} color={color} />
      </View>
      <Text style={styles.cardTitle}>{title}</Text>
      <Text style={styles.cardValue}>
        {typeof value === 'number' ? value.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 }) : value}{suffix}
      </Text>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Dashboard</Text>
          <Text style={styles.subtitle}>Overview of your investments</Text>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#3B82F6" />
        </View>
      </View>
    );
  }

  const roi = stats.totalInvested > 0
    ? ((stats.totalRefunded + stats.expectedRefunds - stats.totalInvested) / stats.totalInvested * 100)
    : 0;

  const investedStatuses = ['All', 'In Progress', 'End', 'Capital', 'To Come'];
  const interestStatuses = ['All', 'Refund', 'To Come'];

  const dataYears = Array.from(new Set(investments.map(i => i.year)));
  const currentYear = new Date().getFullYear();
  const minYear = dataYears.length > 0 ? Math.min(...dataYears, 2024) : 2024;
  const maxYear = Math.max(currentYear + 10, dataYears.length > 0 ? Math.max(...dataYears) : currentYear);
  const availableYears = Array.from({ length: maxYear - minYear + 1 }, (_, i) => minYear + i);
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  const toggleYear = (year: number) => {
    setSelectedYears(prev => {
      if (prev.includes(year)) {
        return prev.filter(y => y !== year);
      } else {
        return [...prev, year].sort((a, b) => a - b);
      }
    });
  };

  const toggleMonth = (month: number) => {
    setSelectedMonths(prev => {
      if (prev.includes(month)) {
        return prev.filter(m => m !== month);
      } else {
        return [...prev, month].sort((a, b) => a - b);
      }
    });
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Dashboard</Text>
        <Text style={styles.subtitle}>Overview of your investments</Text>
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
        <View style={styles.monthFilterCard}>
          <View style={styles.monthFilterHeader}>
            <Calendar size={20} color="#6B7280" />
            <Text style={styles.monthFilterTitle}>Filter by Period</Text>
          </View>

          <Text style={styles.filterSubLabel}>Years:</Text>
          <TouchableOpacity style={styles.dropdownButton} onPress={() => setYearModalVisible(true)}>
            <Text style={styles.dropdownButtonText}>
              {selectedYears.length === 0 ? 'All years' : `${selectedYears.length} year(s) selected`}
            </Text>
            <Text style={styles.dropdownArrow}>▼</Text>
          </TouchableOpacity>

          {selectedYears.length > 0 && (
            <View style={styles.selectedItemsContainer}>
              {selectedYears.map((year) => (
                <View key={year} style={styles.selectedItem}>
                  <Text style={styles.selectedItemText}>{year}</Text>
                  <TouchableOpacity onPress={() => toggleYear(year)}>
                    <Text style={styles.removeItemText}>×</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          )}

          <Text style={styles.filterSubLabel}>Months:</Text>
          <TouchableOpacity style={styles.dropdownButton} onPress={() => setMonthModalVisible(true)}>
            <Text style={styles.dropdownButtonText}>
              {selectedMonths.length === 0 ? 'All months' : `${selectedMonths.length} month(s) selected`}
            </Text>
            <Text style={styles.dropdownArrow}>▼</Text>
          </TouchableOpacity>

          {selectedMonths.length > 0 && (
            <View style={styles.selectedItemsContainer}>
              {selectedMonths.map((month) => (
                <View key={month} style={styles.selectedItem}>
                  <Text style={styles.selectedItemText}>{monthNames[month - 1]}</Text>
                  <TouchableOpacity onPress={() => toggleMonth(month)}>
                    <Text style={styles.removeItemText}>×</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          )}
        </View>

        <View style={styles.interestCard}>
          <View style={styles.investedHeader}>
            <View style={[styles.iconContainer, { backgroundColor: '#8B5CF620' }]}>
              <TrendingDown size={24} color="#8B5CF6" />
            </View>
            <View style={styles.investedInfo}>
              <Text style={styles.investedTitle}>Total Interest</Text>
              <Text style={styles.investedValue}>
                {stats.totalInterest.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })} ฿
              </Text>
            </View>
          </View>
          <Text style={styles.filterLabel}>Filter by status:</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll}>
            <View style={styles.filterContainer}>
              {interestStatuses.map((status) => (
                <TouchableOpacity
                  key={status}
                  style={[
                    styles.filterChip,
                    interestStatusFilter === status && styles.filterChipActive
                  ]}
                  onPress={() => setInterestStatusFilter(status)}>
                  <Text style={[
                    styles.filterChipText,
                    interestStatusFilter === status && styles.filterChipTextActive
                  ]}>
                    {status}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>
        </View>

        <View style={styles.row}>
          <View style={styles.investedCard}>
            <View style={styles.investedHeader}>
              <View style={[styles.iconContainer, { backgroundColor: '#3B82F620' }]}>
                <BadgeDollarSign size={20} color="#3B82F6" />
              </View>
              <View style={styles.investedInfo}>
                <Text style={styles.investedTitle}>Total Invested</Text>
                <Text style={styles.investedValue} numberOfLines={1} adjustsFontSizeToFit>
                  {stats.totalInvested.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })} ฿
                </Text>
              </View>
            </View>
            <Text style={styles.filterLabel}>Filter by status:</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll}>
              <View style={styles.filterContainer}>
                {investedStatuses.map((status) => (
                  <TouchableOpacity
                    key={status}
                    style={[
                      styles.filterChip,
                      investedStatusFilter === status && styles.filterChipActive
                    ]}
                    onPress={() => setInvestedStatusFilter(status)}>
                    <Text style={[
                      styles.filterChipText,
                      investedStatusFilter === status && styles.filterChipTextActive
                    ]}>
                      {status}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
          </View>

          <View style={styles.capitalCard}>
            <View style={styles.investedHeader}>
              <View style={[styles.iconContainer, { backgroundColor: '#F59E0B20' }]}>
                <BadgeDollarSign size={20} color="#F59E0B" />
              </View>
              <View style={styles.investedInfo}>
                <Text style={styles.investedTitle}>Capital</Text>
                <Text style={styles.investedValue} numberOfLines={1} adjustsFontSizeToFit>
                  80,000 ฿
                </Text>
              </View>
            </View>
          </View>
        </View>

        <View style={styles.row}>
          <StatCard
            icon={TrendingUp}
            title="Total Refunded"
            value={stats.totalRefunded}
            color="#10B981"
          />
          <StatCard
            icon={Target}
            title="Expected Refunds"
            value={stats.expectedRefunds}
            color="#F59E0B"
          />
        </View>

        <View style={styles.row}>
          <StatCard
            icon={Target}
            title="Active Investments"
            value={stats.activeInvestments}
            suffix=""
            color="#3B82F6"
          />
          <View style={styles.card}>
            <View style={[styles.iconContainer, { backgroundColor: '#10B98120' }]}>
              <TrendingUp size={24} color="#10B981" />
            </View>
            <Text style={styles.cardTitle}>ROI</Text>
            <Text style={[styles.cardValue, roi >= 0 ? styles.roiPositive : styles.roiNegative]}>
              {roi >= 0 ? '+' : ''}{roi.toFixed(2)}%
            </Text>
          </View>
        </View>

      </ScrollView>

      <Modal
        visible={yearModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setYearModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Years</Text>
              <TouchableOpacity onPress={() => setYearModalVisible(false)}>
                <Text style={styles.modalClose}>Done</Text>
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.modalScroll}>
              <View style={styles.modalGrid}>
                {availableYears.map((year) => (
                  <TouchableOpacity
                    key={year}
                    style={[
                      styles.modalItem,
                      selectedYears.includes(year) && styles.modalItemActive
                    ]}
                    onPress={() => toggleYear(year)}>
                    <Text style={[
                      styles.modalItemText,
                      selectedYears.includes(year) && styles.modalItemTextActive
                    ]}>
                      {year}
                    </Text>
                    {selectedYears.includes(year) && (
                      <Text style={styles.checkmark}>✓</Text>
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal
        visible={monthModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setMonthModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Months</Text>
              <TouchableOpacity onPress={() => setMonthModalVisible(false)}>
                <Text style={styles.modalClose}>Done</Text>
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.modalScroll}>
              <View style={styles.modalGrid}>
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((month) => (
                  <TouchableOpacity
                    key={month}
                    style={[
                      styles.modalItem,
                      selectedMonths.includes(month) && styles.modalItemActive
                    ]}
                    onPress={() => toggleMonth(month)}>
                    <Text style={[
                      styles.modalItemText,
                      selectedMonths.includes(month) && styles.modalItemTextActive
                    ]}>
                      {monthNames[month - 1]}
                    </Text>
                    {selectedMonths.includes(month) && (
                      <Text style={styles.checkmark}>✓</Text>
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    padding: 20,
    paddingTop: 60,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: '#6B7280',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 16,
  },
  monthFilterCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  monthFilterHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  monthFilterTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
  },
  filterSubLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
    marginTop: 12,
    marginBottom: 8,
  },
  investedCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  interestCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  capitalCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  investedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  investedInfo: {
    flex: 1,
  },
  investedTitle: {
    fontSize: 11,
    color: '#6B7280',
    marginBottom: 4,
    fontWeight: '500',
  },
  investedValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
  },
  filterLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 8,
    fontWeight: '500',
  },
  filterScroll: {
    marginHorizontal: -20,
    paddingHorizontal: 20,
  },
  filterContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    minWidth: 65,
    alignItems: 'center',
  },
  filterChipActive: {
    backgroundColor: '#3B82F6',
    borderColor: '#3B82F6',
  },
  filterChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#6B7280',
    textAlign: 'center',
  },
  filterChipTextActive: {
    color: '#FFFFFF',
  },
  row: {
    flexDirection: 'row',
    marginBottom: 16,
    gap: 16,
  },
  card: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardTitle: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
    fontWeight: '500',
    marginTop: 12,
  },
  cardValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
  },
  fullCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  fullCardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  roiPositive: {
    color: '#10B981',
  },
  roiNegative: {
    color: '#EF4444',
  },
  dropdownButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
    marginTop: 4,
  },
  dropdownButtonText: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '500',
  },
  dropdownArrow: {
    fontSize: 10,
    color: '#6B7280',
  },
  selectedItemsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  selectedItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    backgroundColor: '#3B82F6',
    gap: 5,
  },
  selectedItemText: {
    fontSize: 12,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  removeItemText: {
    fontSize: 18,
    color: '#FFFFFF',
    fontWeight: '600',
    lineHeight: 18,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '70%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
  },
  modalClose: {
    fontSize: 16,
    fontWeight: '600',
    color: '#3B82F6',
  },
  modalScroll: {
    padding: 16,
  },
  modalGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  modalItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '48%',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
    borderWidth: 2,
    borderColor: '#E5E7EB',
  },
  modalItemActive: {
    backgroundColor: '#DBEAFE',
    borderColor: '#3B82F6',
  },
  modalItemText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  modalItemTextActive: {
    color: '#3B82F6',
  },
  checkmark: {
    fontSize: 18,
    color: '#3B82F6',
    fontWeight: '700',
  },
});
