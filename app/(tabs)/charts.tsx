import { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, TouchableOpacity, Modal } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { supabase } from '@/lib/supabase';

export default function ChartsScreen() {
  const [loading, setLoading] = useState(true);
  const [monthlyData, setMonthlyData] = useState<any[]>([]);
  const [selectedYears, setSelectedYears] = useState<number[]>([]);
  const [selectedMonths, setSelectedMonths] = useState<number[]>([]);
  const [availableYears, setAvailableYears] = useState<number[]>([]);
  const [yearModalVisible, setYearModalVisible] = useState(false);
  const [monthModalVisible, setMonthModalVisible] = useState(false);

  const fetchMonthlyData = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('investments')
        .select('*');

      if (error) throw error;

      const investments = data || [];
      const monthlyMap = new Map();

      investments.forEach(inv => {
        const key = `${inv.year}-${String(inv.month).padStart(2, '0')}`;
        if (!monthlyMap.has(key)) {
          monthlyMap.set(key, {
            year: inv.year,
            month: inv.month,
            invested: 0,
            refunded: 0,
            interest: 0,
            expected: 0,
          });
        }

        const monthData = monthlyMap.get(key);
        if (inv.investment > 0) {
          monthData.invested += inv.investment;
        }
        if (inv.status === 'Refund' || inv.status === 'End' || inv.status === 'Capital') {
          monthData.refunded += inv.refund;
          monthData.interest += inv.interest;
        }
        if (inv.status === 'To Come') {
          monthData.expected += inv.refund;
        }
      });

      const sortedData = Array.from(monthlyMap.values())
        .sort((a, b) => {
          if (a.year !== b.year) return a.year - b.year;
          return a.month - b.month;
        });

      setMonthlyData(sortedData);

      const dataYears = Array.from(new Set(sortedData.map(d => d.year)));
      const currentYear = new Date().getFullYear();
      const minYear = dataYears.length > 0 ? Math.min(...dataYears, 2024) : 2024;
      const maxYear = dataYears.length > 0 ? Math.max(...dataYears, currentYear + 10) : currentYear + 10;
      const years = Array.from({ length: maxYear - minYear + 1 }, (_, i) => minYear + i);
      setAvailableYears(years);
    } catch (error) {
      console.error('Error fetching monthly data:', error);
      setMonthlyData([]);
      setAvailableYears([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchMonthlyData();
    }, [fetchMonthlyData])
  );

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

  const displayData = monthlyData.filter(d =>
    selectedYears.includes(d.year) && selectedMonths.includes(d.month)
  );

  const maxValue = displayData.length > 0 ? Math.max(
    ...displayData.map(d => Math.max(d.invested || 0, d.refunded || 0, d.expected || 0, d.interest || 0)),
    1
  ) : 1;

  const generateYAxisLabels = (max: number) => {
    const step = Math.ceil(max / 5 / 10000) * 10000;
    const labels = [];
    for (let i = 0; i <= 5; i++) {
      labels.push(step * i);
    }
    return labels.reverse();
  };

  const yAxisLabels = generateYAxisLabels(maxValue);

  const BarChart = ({ data }: any) => {
    if (data.length === 0) {
      return (
        <View style={styles.emptyChart}>
          <Text style={styles.emptyText}>No months selected</Text>
        </View>
      );
    }

    return (
      <View style={styles.chartContainer}>
        <View style={styles.yAxis}>
          {yAxisLabels.map((value, index) => (
            <View key={index} style={styles.yAxisLabel}>
              <Text style={styles.yAxisText}>{(value / 1000).toFixed(0)}k</Text>
            </View>
          ))}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chartScroll}>
          <View style={styles.chart}>
            {data.map((item: any, index: number) => {
              const investedHeight = maxValue > 0 ? (item.invested / maxValue) * 200 : 0;
              const refundedHeight = maxValue > 0 ? (item.refunded / maxValue) * 200 : 0;
              const expectedHeight = maxValue > 0 ? (item.expected / maxValue) * 200 : 0;
              const interestHeight = maxValue > 0 ? (item.interest / maxValue) * 200 : 0;

              return (
                <View key={index} style={styles.barGroup}>
                  <View style={styles.bars}>
                    {item.invested > 0 && (
                      <View style={[styles.bar, styles.barInvested, { height: Math.max(investedHeight, 4) }]} />
                    )}
                    {item.refunded > 0 && (
                      <View style={[styles.bar, styles.barRefunded, { height: Math.max(refundedHeight, 4) }]} />
                    )}
                    {item.expected > 0 && (
                      <View style={[styles.bar, styles.barExpected, { height: Math.max(expectedHeight, 4) }]} />
                    )}
                    {item.interest > 0 && (
                      <View style={[styles.bar, styles.barInterest, { height: Math.max(interestHeight, 4) }]} />
                    )}
                  </View>
                  <Text style={styles.barLabel}>
                    {monthNames[item.month - 1]}
                  </Text>
                </View>
              );
            })}
          </View>
        </ScrollView>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Charts</Text>
          <Text style={styles.subtitle}>Visual analysis of your investments</Text>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#3B82F6" />
        </View>
      </View>
    );
  }

  const availableMonths = selectedYears.length > 0 ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] : [];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Charts</Text>
        <Text style={styles.subtitle}>Visual analysis of your investments</Text>
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Interest Trend</Text>
          <Text style={styles.cardSubtitle}>Last 6 months of interest earned</Text>

          <View style={styles.interestChartContainer}>
            {(() => {
              const now = new Date();
              const last6Months = [];

              for (let i = 5; i >= 0; i--) {
                const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
                const year = date.getFullYear();
                const month = date.getMonth() + 1;

                const monthData = monthlyData.find(d => d.year === year && d.month === month);
                last6Months.push({
                  year,
                  month,
                  interest: monthData?.interest || 0,
                });
              }

              const maxInterest = Math.max(...last6Months.map(d => d.interest), 1);
              const yLabels = [];
              const step = Math.ceil(maxInterest / 4 / 1000) * 1000;
              for (let i = 0; i <= 4; i++) {
                yLabels.push(step * i);
              }
              yLabels.reverse();

              return (
                <View style={styles.chartContainer}>
                  <View style={styles.yAxis}>
                    {yLabels.map((value, index) => (
                      <View key={index} style={styles.yAxisLabel}>
                        <Text style={styles.yAxisText}>{(value / 1000).toFixed(0)}k</Text>
                      </View>
                    ))}
                  </View>

                  <View style={styles.interestChart}>
                    {last6Months.map((item, index) => {
                      const height = maxInterest > 0 ? (item.interest / maxInterest) * 180 : 0;
                      return (
                        <View key={index} style={styles.interestBarGroup}>
                          <View style={styles.interestBars}>
                            <View style={[styles.interestBar, { height: Math.max(height, 4) }]} />
                          </View>
                          <Text style={styles.barLabel}>{monthNames[item.month - 1]}</Text>
                          <Text style={styles.interestValue}>฿{(item.interest / 1000).toFixed(1)}k</Text>
                        </View>
                      );
                    })}
                  </View>
                </View>
              );
            })()}
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Select Years</Text>
          <Text style={styles.cardSubtitle}>Choose one or more years to view</Text>

          <TouchableOpacity style={styles.dropdownButton} onPress={() => setYearModalVisible(true)}>
            <Text style={styles.dropdownButtonText}>
              {selectedYears.length === 0 ? 'Select years...' : `${selectedYears.length} year(s) selected`}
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
        </View>

        {selectedYears.length > 0 && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Select Months</Text>
            <Text style={styles.cardSubtitle}>Choose one or more months to compare</Text>

            <TouchableOpacity style={styles.dropdownButton} onPress={() => setMonthModalVisible(true)}>
              <Text style={styles.dropdownButtonText}>
                {selectedMonths.length === 0 ? 'Select months...' : `${selectedMonths.length} month(s) selected`}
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
        )}

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Monthly Overview</Text>

          <View style={styles.legend}>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#3B82F6' }]} />
              <Text style={styles.legendText}>Invested</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#10B981' }]} />
              <Text style={styles.legendText}>Refunded</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#F59E0B' }]} />
              <Text style={styles.legendText}>Expected</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#8B5CF6' }]} />
              <Text style={styles.legendText}>Interest</Text>
            </View>
          </View>
          <BarChart data={displayData} />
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
  card: {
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
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  cardSubtitle: {
    fontSize: 13,
    color: '#6B7280',
    marginBottom: 16,
  },
  yearChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  yearChip: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    borderWidth: 2,
    borderColor: '#E5E7EB',
  },
  yearChipActive: {
    backgroundColor: '#3B82F6',
    borderColor: '#3B82F6',
  },
  yearChipText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  yearChipTextActive: {
    color: '#FFFFFF',
  },
  monthGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  monthChip: {
    width: '22%',
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
    borderWidth: 2,
    borderColor: '#E5E7EB',
    alignItems: 'center',
  },
  monthChipActive: {
    backgroundColor: '#3B82F6',
    borderColor: '#3B82F6',
  },
  monthChipDisabled: {
    backgroundColor: '#F9FAFB',
    borderColor: '#F3F4F6',
    opacity: 0.5,
  },
  monthChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6B7280',
  },
  monthChipTextActive: {
    color: '#FFFFFF',
  },
  monthChipTextDisabled: {
    color: '#D1D5DB',
  },
  legend: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginVertical: 20,
    gap: 12,
    flexWrap: 'wrap',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  legendText: {
    fontSize: 11,
    color: '#6B7280',
  },
  chartContainer: {
    flexDirection: 'row',
  },
  yAxis: {
    width: 40,
    height: 220,
    justifyContent: 'space-between',
    paddingRight: 8,
  },
  yAxisLabel: {
    height: 44,
    justifyContent: 'center',
  },
  yAxisText: {
    fontSize: 10,
    color: '#9CA3AF',
    textAlign: 'right',
  },
  chartScroll: {
    flex: 1,
  },
  chart: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: 250,
    gap: 8,
    paddingRight: 20,
  },
  barGroup: {
    alignItems: 'center',
    width: 70,
  },
  bars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 2,
    height: 220,
  },
  bar: {
    width: 14,
    borderRadius: 4,
    minHeight: 4,
  },
  barInvested: {
    backgroundColor: '#3B82F6',
  },
  barRefunded: {
    backgroundColor: '#10B981',
  },
  barExpected: {
    backgroundColor: '#F59E0B',
  },
  barInterest: {
    backgroundColor: '#8B5CF6',
  },
  barLabel: {
    fontSize: 9,
    color: '#6B7280',
    marginTop: 8,
    textAlign: 'center',
  },
  emptyChart: {
    height: 200,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: '#9CA3AF',
  },
  dropdownButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
  },
  dropdownButtonText: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  dropdownArrow: {
    fontSize: 12,
    color: '#6B7280',
  },
  selectedItemsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  selectedItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#3B82F6',
    gap: 6,
  },
  selectedItemText: {
    fontSize: 13,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  removeItemText: {
    fontSize: 20,
    color: '#FFFFFF',
    fontWeight: '600',
    lineHeight: 20,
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
  interestChartContainer: {
    marginTop: 16,
  },
  interestChart: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: 220,
    gap: 12,
    paddingLeft: 8,
    flex: 1,
  },
  interestBarGroup: {
    alignItems: 'center',
    flex: 1,
  },
  interestBars: {
    width: '100%',
    alignItems: 'center',
    height: 200,
    justifyContent: 'flex-end',
  },
  interestBar: {
    width: '80%',
    borderRadius: 6,
    backgroundColor: '#8B5CF6',
    minHeight: 4,
  },
  interestValue: {
    fontSize: 10,
    color: '#8B5CF6',
    marginTop: 4,
    fontWeight: '600',
  },
});
