import { useState, useCallback, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity, ScrollView, Modal, TextInput, Alert, Platform } from 'react-native';
import { Picker } from '@react-native-picker/picker';
import { Calendar as RNCalendar } from 'react-native-calendars';
import { useFocusEffect } from 'expo-router';
import { Plus, X, Edit2, Trash2, ArrowUpDown, Search, Download, Upload, Trash, Calendar } from 'lucide-react-native';
import { supabase, Investment } from '@/lib/supabase';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';

type SortField = 'date' | 'investment' | 'refund' | 'reference';
type SortOrder = 'asc' | 'desc';

export default function InvestmentsScreen() {
  const [investments, setInvestments] = useState<Investment[]>([]);
  const [filteredInvestments, setFilteredInvestments] = useState<Investment[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedStatus, setSelectedStatus] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [dateSearchQuery, setDateSearchQuery] = useState<string>('');
  const [sortField, setSortField] = useState<SortField>('reference');
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc');
  const [modalVisible, setModalVisible] = useState(false);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [deleteAllModalVisible, setDeleteAllModalVisible] = useState(false);
  const [investmentToDelete, setInvestmentToDelete] = useState<string | null>(null);
  const [editingInvestment, setEditingInvestment] = useState<Investment | null>(null);
  const [datePickerVisible, setDatePickerVisible] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState('');
  const [formData, setFormData] = useState({
    investment: '',
    reference: '',
    duration: '',
    status: 'In Progress',
    refund: '',
    interest: '',
  });

  const fetchInvestments = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('investments')
        .select('*');

      if (error) throw error;
      const investmentData = data || [];
      setInvestments(investmentData);
    } catch (error) {
      console.error('Error fetching investments:', error);
      setInvestments([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const filterAndSortInvestments = useCallback((
    data: Investment[],
    status: string,
    field: SortField,
    order: SortOrder,
    search: string
  ) => {
    let filtered = status === 'All' ? data : data.filter(inv => inv.status === status);

    if (search.trim() !== '') {
      const searchTerm = search.trim();
      filtered = filtered.filter(inv => {
        const refParts = inv.reference.split('-');
        return refParts.some(part => part === searchTerm);
      });
    }

    filtered.sort((a, b) => {
      let compareA: any, compareB: any;

      if (field === 'date') {
        compareA = new Date(a.year, a.month - 1, a.day).getTime();
        compareB = new Date(b.year, b.month - 1, b.day).getTime();
      } else if (field === 'reference') {
        compareA = parseInt(a.reference) || 0;
        compareB = parseInt(b.reference) || 0;
      } else {
        compareA = a[field];
        compareB = b[field];
      }

      return order === 'asc' ? compareA - compareB : compareB - compareA;
    });

    setFilteredInvestments(filtered);
  }, []);

  const toggleSort = (field: SortField) => {
    const newOrder = sortField === field && sortOrder === 'asc' ? 'desc' : 'asc';
    setSortField(field);
    setSortOrder(newOrder);
    filterAndSortInvestments(investments, selectedStatus, field, newOrder, searchQuery);
  };

  useEffect(() => {
    if (investments.length === 0) {
      setFilteredInvestments([]);
      return;
    }

    let filtered = [...investments];

    if (dateSearchQuery.trim() !== '') {
      filtered = filtered.filter(inv => {
        const dateStr = `${String(inv.day).padStart(2, '0')}/${String(inv.month).padStart(2, '0')}/${inv.year}`;
        return dateStr.includes(dateSearchQuery.trim());
      });
    }

    filterAndSortInvestments(filtered, selectedStatus, sortField, sortOrder, searchQuery);
  }, [investments, dateSearchQuery, selectedStatus, sortField, sortOrder, searchQuery]);

  const filterByStatus = (status: string) => {
    setSelectedStatus(status);
  };

  useFocusEffect(
    useCallback(() => {
      fetchInvestments();
    }, [fetchInvestments])
  );

  const handleSearch = (text: string) => {
    setSearchQuery(text);
  };

  const handleDateSearch = (text: string) => {
    setDateSearchQuery(text);
  };

  const openAddModal = () => {
    setEditingInvestment(null);
    setSelectedDate(new Date().toISOString().split('T')[0]);
    setFormData({
      investment: '',
      reference: '',
      duration: '',
      status: 'In Progress',
      refund: '',
      interest: '',
    });
    setModalVisible(true);
  };

  const openEditModal = (investment: Investment) => {
    setEditingInvestment(investment);
    const dateStr = `${investment.year}-${String(investment.month).padStart(2, '0')}-${String(investment.day).padStart(2, '0')}`;
    setSelectedDate(dateStr);
    setFormData({
      investment: investment.investment.toString(),
      reference: investment.reference,
      duration: investment.duration.toString(),
      status: investment.status,
      refund: investment.refund.toString(),
      interest: investment.interest.toString(),
    });
    setModalVisible(true);
  };

  const handleSave = async () => {
    console.log('handleSave called!');
    console.log('Current selectedDate:', selectedDate);
    console.log('Current formData:', formData);

    try {
      const dateParts = selectedDate.split('-');
      const year = parseInt(dateParts[0]);
      const month = parseInt(dateParts[1]);
      const day = parseInt(dateParts[2]);
      const investment = parseFloat(formData.investment);
      const duration = parseInt(formData.duration);
      const refund = parseFloat(formData.refund);
      const interest = parseFloat(formData.interest);

      console.log('Parsed values:', {
        selectedDate,
        dateParts,
        day,
        month,
        year,
        investment,
        duration,
        refund,
        interest,
        reference: formData.reference
      });

      if (isNaN(investment)) {
        Alert.alert('Validation Error', 'Please fill in all required fields: Date and Investment Amount');
        return;
      }

      if (!formData.reference || formData.reference.trim() === '') {
        Alert.alert('Validation Error', 'Please enter a reference number');
        return;
      }

      const investmentData = {
        day,
        month,
        year,
        investment,
        reference: formData.reference.trim(),
        duration: isNaN(duration) ? 0 : duration,
        status: formData.status,
        refund: isNaN(refund) ? 0 : refund,
        interest: isNaN(interest) ? 0 : interest,
      };

      console.log('Investment data to insert:', investmentData);

      if (editingInvestment) {
        const { error } = await supabase
          .from('investments')
          .update(investmentData)
          .eq('id', editingInvestment.id);

        if (error) {
          console.error('Update error:', error);
          throw error;
        }
        console.log('Investment updated successfully');
      } else {
        const { data, error } = await supabase
          .from('investments')
          .insert([investmentData])
          .select();

        if (error) {
          console.error('Insert error:', error);
          throw error;
        }
        console.log('Investment created successfully:', data);
      }

      setModalVisible(false);
      await fetchInvestments();

      if (Platform.OS === 'web') {
        alert(editingInvestment ? 'Investment updated successfully!' : 'Investment created successfully!');
      } else {
        Alert.alert('Success', editingInvestment ? 'Investment updated successfully!' : 'Investment created successfully!');
      }
    } catch (error: any) {
      console.error('Error saving investment:', error);
      const errorMessage = error?.message || 'Failed to save investment';
      if (Platform.OS === 'web') {
        alert('Error: ' + errorMessage);
      } else {
        Alert.alert('Error', errorMessage);
      }
    }
  };

  const handleDelete = (id: string) => {
    setInvestmentToDelete(id);
    setDeleteModalVisible(true);
  };

  const confirmDelete = async () => {
    if (!investmentToDelete) return;

    try {
      const { error } = await supabase
        .from('investments')
        .delete()
        .eq('id', investmentToDelete);

      if (error) throw error;
      setDeleteModalVisible(false);
      setInvestmentToDelete(null);
      fetchInvestments();
    } catch (error) {
      console.error('Error deleting investment:', error);
      if (Platform.OS === 'web') {
        alert('Failed to delete investment');
      } else {
        Alert.alert('Error', 'Failed to delete investment');
      }
    }
  };

  const cancelDelete = () => {
    setDeleteModalVisible(false);
    setInvestmentToDelete(null);
  };

  const handleBackup = async () => {
    try {
      const { data, error } = await supabase
        .from('investments')
        .select('*');

      if (error) throw error;

      const jsonString = JSON.stringify(data, null, 2);
      const fileName = `investments_backup_${new Date().toISOString().split('T')[0]}.json`;

      if (Platform.OS === 'web') {
        const blob = new Blob([jsonString], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        alert('Backup downloaded successfully!');
      } else {
        const fileUri = FileSystem.cacheDirectory + fileName;
        await FileSystem.writeAsStringAsync(fileUri, jsonString);

        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(fileUri, {
            mimeType: 'application/json',
            dialogTitle: 'Save your investments backup',
            UTI: 'public.json'
          });
          Alert.alert('Success', 'Backup created successfully!');
        } else {
          Alert.alert('Success', `Backup saved to: ${fileUri}`);
        }
      }
    } catch (error) {
      console.error('Error creating backup:', error);
      if (Platform.OS === 'web') {
        alert('Failed to create backup');
      } else {
        Alert.alert('Error', 'Failed to create backup');
      }
    }
  };

  const parseCSV = (csvContent: string): any[] => {
    const lines = csvContent.trim().split('\n');
    const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
    const data = [];

    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',').map(v => v.trim().replace(/"/g, ''));
      const row: any = {};
      headers.forEach((header, index) => {
        row[header] = values[index] ? values[index].trim() : '';
      });
      data.push(row);
    }

    return data;
  };

  const mapStatus = (status: string): string => {
    const statusMap: { [key: string]: string } = {
      'En Cours': 'In Progress',
      'A Venir': 'To Come',
      'Terminé': 'End',
      'Remboursé': 'Refund',
      'In Progress': 'In Progress',
      'To Come': 'To Come',
      'End': 'End',
      'Refund': 'Refund',
      'Capital': 'Capital',
    };
    return statusMap[status] || 'To Come';
  };

  const handleUpload = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/json', 'text/csv', 'text/comma-separated-values'],
      });

      if (result.canceled) {
        return;
      }

      setUploading(true);
      setUploadProgress('Reading file...');

      const fileUri = result.assets[0].uri;
      const fileName = result.assets[0].name || '';
      const response = await fetch(fileUri);
      const fileContent = await response.text();

      setUploadProgress('Parsing data...');
      let dataToInsert: any[] = [];

      if (fileName.endsWith('.csv')) {
        const csvData = parseCSV(fileContent);
        dataToInsert = csvData.map(row => {
          const day = parseInt(row.Day || row.day || '1');
          const month = parseInt(row.Month || row.month || '1');
          const year = parseInt(row.Year || row.year || new Date().getFullYear().toString());

          const investmentStr = (row.Investment || row.investment || '0').trim();
          const refundStr = (row.Refund || row.refund || '0').trim();
          const interestStr = (row.Interest || row.interest || '0').trim();
          const durationStr = (row.Duration || row.duration || '0').trim();

          const investment = investmentStr ? parseFloat(investmentStr) : 0;
          const refund = refundStr ? parseFloat(refundStr) : 0;
          const interest = interestStr ? parseFloat(interestStr) : 0;

          let duration = 0;
          if (durationStr && durationStr.toLowerCase() !== 'unknown') {
            duration = parseInt(durationStr) || 0;
          }

          const rawStatus = row.Status || row.status || 'To Come';
          const status = mapStatus(rawStatus);
          const reference = (row.Reference || row.reference || '').trim();

          return {
            day,
            month,
            year,
            investment,
            refund,
            status,
            reference,
            duration,
            interest,
          };
        });
      } else {
        const jsonData = JSON.parse(fileContent);
        if (!Array.isArray(jsonData)) {
          throw new Error('Invalid backup file format');
        }
        dataToInsert = jsonData.map(item => {
          const { id, created_at, ...investmentData } = item;
          return investmentData;
        });
      }

      let successCount = 0;
      let errorCount = 0;

      setUploadProgress(`Uploading 0 of ${dataToInsert.length} investments...`);

      for (let i = 0; i < dataToInsert.length; i++) {
        const investment = dataToInsert[i];
        setUploadProgress(`Uploading ${i + 1} of ${dataToInsert.length} investments...`);

        const { error } = await supabase
          .from('investments')
          .insert([investment]);

        if (error) {
          console.error('Error inserting investment:', error, investment);
          errorCount++;
        } else {
          successCount++;
        }
      }

      setUploadProgress('Refreshing data...');
      fetchInvestments();

      setUploading(false);
      setUploadProgress('');

      if (Platform.OS === 'web') {
        if (errorCount > 0) {
          alert(`Upload completed: ${successCount} successful, ${errorCount} failed. Check console for details.`);
        } else {
          alert(`Successfully uploaded ${successCount} investment(s)!`);
        }
      } else {
        if (errorCount > 0) {
          Alert.alert('Upload Completed', `${successCount} successful, ${errorCount} failed. Check console for details.`);
        } else {
          Alert.alert('Success', `Successfully uploaded ${successCount} investment(s)!`);
        }
      }
    } catch (error) {
      console.error('Error uploading backup:', error);
      setUploading(false);
      setUploadProgress('');
      if (Platform.OS === 'web') {
        alert('Failed to upload backup. Please check the file format.');
      } else {
        Alert.alert('Error', 'Failed to upload backup. Please check the file format.');
      }
    }
  };

  const handleDeleteAll = () => {
    setDeleteAllModalVisible(true);
  };

  const confirmDeleteAll = async () => {
    try {
      const { error } = await supabase
        .from('investments')
        .delete()
        .neq('id', '00000000-0000-0000-0000-000000000000');

      if (error) throw error;

      setDeleteAllModalVisible(false);
      fetchInvestments();

      if (Platform.OS === 'web') {
        alert('All investments deleted successfully!');
      } else {
        Alert.alert('Success', 'All investments deleted successfully!');
      }
    } catch (error) {
      console.error('Error deleting all investments:', error);
      if (Platform.OS === 'web') {
        alert('Failed to delete all investments');
      } else {
        Alert.alert('Error', 'Failed to delete all investments');
      }
    }
  };

  const cancelDeleteAll = () => {
    setDeleteAllModalVisible(false);
  };

  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'In Progress':
        return styles.badgeInProgress;
      case 'Refund':
      case 'End':
        return styles.badgeCompleted;
      case 'To Come':
        return styles.badgePending;
      case 'Capital':
        return styles.badgeCapital;
      default:
        return styles.badgeDefault;
    }
  };

  const renderInvestment = ({ item }: { item: Investment }) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.cardReference}>Ref. {item.reference}</Text>
        <View style={styles.cardActions}>
          <Text style={[styles.badge, getStatusStyle(item.status)]}>
            {item.status}
          </Text>
          <TouchableOpacity onPress={() => openEditModal(item)} style={styles.iconButton}>
            <Edit2 size={18} color="#3B82F6" />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => handleDelete(item.id)} style={styles.iconButton}>
            <Trash2 size={18} color="#EF4444" />
          </TouchableOpacity>
        </View>
      </View>
      <View style={styles.cardRow}>
        <Text style={styles.cardLabel}>Date:</Text>
        <Text style={styles.cardValue}>{item.day}/{item.month}/{item.year}</Text>
      </View>
      <View style={styles.cardRow}>
        <Text style={styles.cardLabel}>Investment:</Text>
        <Text style={styles.cardValue}>{(item.investment || 0).toLocaleString()} ฿</Text>
      </View>
      <View style={styles.cardRow}>
        <Text style={styles.cardLabel}>Duration:</Text>
        <Text style={styles.cardValue}>{item.duration || 'N/A'} weeks</Text>
      </View>
      <View style={styles.cardRow}>
        <Text style={styles.cardLabel}>Interest:</Text>
        <Text style={styles.cardValue}>{(item.interest || 0).toLocaleString()} ฿</Text>
      </View>
      <View style={styles.cardRow}>
        <Text style={styles.cardLabel}>Refund:</Text>
        <Text style={styles.cardValueBold}>{(item.refund || 0).toLocaleString()} ฿</Text>
      </View>
    </View>
  );

  const statuses = ['All', 'In Progress', 'Refund', 'To Come', 'End', 'Capital'];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.title}>Investments</Text>
            <Text style={styles.subtitle}>Track and manage your investments</Text>
          </View>
          <TouchableOpacity style={styles.addButton} onPress={openAddModal}>
            <Plus size={24} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
        <View style={styles.actionButtonsContainer}>
          <TouchableOpacity style={styles.actionButton} onPress={handleBackup}>
            <Download size={18} color="#10B981" />
            <Text style={styles.actionButtonText}>Backup</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionButton, uploading && styles.actionButtonDisabled]}
            onPress={handleUpload}
            disabled={uploading}>
            <Upload size={18} color={uploading ? "#9CA3AF" : "#3B82F6"} />
            <Text style={[styles.actionButtonText, uploading && styles.actionButtonTextDisabled]}>
              {uploading ? 'Uploading...' : 'Upload'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionButton} onPress={handleDeleteAll}>
            <Trash size={18} color="#EF4444" />
            <Text style={styles.actionButtonText}>Delete All</Text>
          </TouchableOpacity>
        </View>
        {uploading && uploadProgress && (
          <View style={styles.uploadProgressContainer}>
            <ActivityIndicator size="small" color="#3B82F6" />
            <Text style={styles.uploadProgressText}>{uploadProgress}</Text>
          </View>
        )}
      </View>

      <View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filterContainer}
          contentContainerStyle={styles.filterContent}>
          {statuses.map((status) => (
            <TouchableOpacity
              key={status}
              style={[
                styles.filterButton,
                selectedStatus === status && styles.filterButtonActive
              ]}
              onPress={() => filterByStatus(status)}>
              <Text style={[
                styles.filterButtonText,
                selectedStatus === status && styles.filterButtonTextActive
              ]}>
                {status}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
        <View style={styles.activeFilterIndicator}>
          <Text style={styles.activeFilterText}>Active: {selectedStatus}</Text>
        </View>
      </View>

      <View style={styles.searchContainer}>
        <View style={styles.searchRow}>
          <View style={styles.searchInputContainer}>
            <Search size={20} color="#9CA3AF" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search by reference..."
              value={searchQuery}
              onChangeText={handleSearch}
              placeholderTextColor="#9CA3AF"
            />
            {searchQuery !== '' && (
              <TouchableOpacity onPress={() => handleSearch('')}>
                <X size={20} color="#9CA3AF" />
              </TouchableOpacity>
            )}
          </View>
          <View style={styles.searchInputContainer}>
            <Search size={20} color="#9CA3AF" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search by date (DD/MM/YYYY)..."
              value={dateSearchQuery}
              onChangeText={handleDateSearch}
              placeholderTextColor="#9CA3AF"
            />
            {dateSearchQuery !== '' && (
              <TouchableOpacity onPress={() => handleDateSearch('')}>
                <X size={20} color="#9CA3AF" />
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>

      <View style={styles.sortContainer}>
        <TouchableOpacity style={styles.sortButton} onPress={() => toggleSort('date')}>
          <Text style={styles.sortButtonText}>Date</Text>
          <ArrowUpDown size={16} color={sortField === 'date' ? '#3B82F6' : '#6B7280'} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.sortButton} onPress={() => toggleSort('reference')}>
          <Text style={styles.sortButtonText}>Reference</Text>
          <ArrowUpDown size={16} color={sortField === 'reference' ? '#3B82F6' : '#6B7280'} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.sortButton} onPress={() => toggleSort('investment')}>
          <Text style={styles.sortButtonText}>Amount</Text>
          <ArrowUpDown size={16} color={sortField === 'investment' ? '#3B82F6' : '#6B7280'} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.sortButton} onPress={() => toggleSort('refund')}>
          <Text style={styles.sortButtonText}>Refund</Text>
          <ArrowUpDown size={16} color={sortField === 'refund' ? '#3B82F6' : '#6B7280'} />
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.content}>
          <ActivityIndicator size="large" color="#3B82F6" />
        </View>
      ) : filteredInvestments.length === 0 ? (
        <View style={styles.content}>
          <Text style={styles.emptyText}>No investments found</Text>
        </View>
      ) : (
        <FlatList
          data={filteredInvestments}
          renderItem={renderInvestment}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          removeClippedSubviews={false}
          maxToRenderPerBatch={10}
          windowSize={5}
        />
      )}

      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingInvestment ? 'Edit Investment' : 'Add Investment'}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <X size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalScroll}>
              <View style={styles.formGroup}>
                <Text style={styles.label}>Date</Text>
                <TouchableOpacity
                  style={styles.dateDisplayButton}
                  onPress={() => setDatePickerVisible(true)}>
                  <Calendar size={20} color="#3B82F6" />
                  <Text style={styles.dateDisplayText}>
                    {selectedDate ? new Date(selectedDate).toLocaleDateString('en-US', {
                      weekday: 'short',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    }) : 'Pick Date'}
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>Reference</Text>
                <TextInput
                  style={styles.input}
                  value={formData.reference}
                  onChangeText={(text) => setFormData({ ...formData, reference: text })}
                  placeholder="Reference number"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>Investment Amount (฿)</Text>
                <TextInput
                  style={styles.input}
                  value={formData.investment}
                  onChangeText={(text) => setFormData({ ...formData, investment: text })}
                  keyboardType="numeric"
                  placeholder="0"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>Duration (weeks)</Text>
                <TextInput
                  style={styles.input}
                  value={formData.duration}
                  onChangeText={(text) => setFormData({ ...formData, duration: text })}
                  keyboardType="numeric"
                  placeholder="0"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>Status</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {['In Progress', 'To Come', 'Refund', 'End', 'Capital'].map((status) => (
                    <TouchableOpacity
                      key={status}
                      style={[
                        styles.statusOption,
                        formData.status === status && styles.statusOptionActive
                      ]}
                      onPress={() => setFormData({ ...formData, status })}>
                      <Text style={[
                        styles.statusOptionText,
                        formData.status === status && styles.statusOptionTextActive
                      ]}>
                        {status}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>Refund (฿)</Text>
                <TextInput
                  style={styles.input}
                  value={formData.refund}
                  onChangeText={(text) => setFormData({ ...formData, refund: text })}
                  keyboardType="numeric"
                  placeholder="0"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>Interest (฿)</Text>
                <TextInput
                  style={styles.input}
                  value={formData.interest}
                  onChangeText={(text) => setFormData({ ...formData, interest: text })}
                  keyboardType="numeric"
                  placeholder="0"
                />
              </View>

              <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
                <Text style={styles.saveButtonText}>
                  {editingInvestment ? 'Update' : 'Create'}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal
        visible={deleteModalVisible}
        animationType="fade"
        transparent={true}
        onRequestClose={cancelDelete}>
        <View style={styles.deleteModalOverlay}>
          <View style={styles.deleteModalContent}>
            <Text style={styles.deleteModalTitle}>Delete Investment</Text>
            <Text style={styles.deleteModalMessage}>
              Are you sure you want to delete this investment? This action cannot be undone.
            </Text>
            <View style={styles.deleteModalButtons}>
              <TouchableOpacity style={styles.cancelButton} onPress={cancelDelete}>
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.deleteButton} onPress={confirmDelete}>
                <Text style={styles.deleteButtonText}>Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={deleteAllModalVisible}
        animationType="fade"
        transparent={true}
        onRequestClose={cancelDeleteAll}>
        <View style={styles.deleteModalOverlay}>
          <View style={styles.deleteModalContent}>
            <Text style={styles.deleteModalTitle}>Delete All Investments</Text>
            <Text style={styles.deleteModalMessage}>
              Are you sure you want to delete ALL investments? This action cannot be undone and will permanently remove all your data.
            </Text>
            <View style={styles.deleteModalButtons}>
              <TouchableOpacity style={styles.cancelButton} onPress={cancelDeleteAll}>
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.deleteButton} onPress={confirmDeleteAll}>
                <Text style={styles.deleteButtonText}>Delete All</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={datePickerVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setDatePickerVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.calendarModal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Date</Text>
              <TouchableOpacity onPress={() => setDatePickerVisible(false)}>
                <X size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            <RNCalendar
              current={selectedDate}
              onDayPress={(day) => {
                setSelectedDate(day.dateString);
                setDatePickerVisible(false);
              }}
              markedDates={{
                [selectedDate]: { selected: true, selectedColor: '#3B82F6' }
              }}
              theme={{
                backgroundColor: '#ffffff',
                calendarBackground: '#ffffff',
                textSectionTitleColor: '#374151',
                selectedDayBackgroundColor: '#3B82F6',
                selectedDayTextColor: '#ffffff',
                todayTextColor: '#3B82F6',
                dayTextColor: '#1F2937',
                textDisabledColor: '#D1D5DB',
                monthTextColor: '#1F2937',
                textMonthFontWeight: 'bold',
                textDayFontSize: 16,
                textMonthFontSize: 18,
                textDayHeaderFontSize: 14
              }}
            />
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
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
  actionButtonsContainer: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  actionButtonDisabled: {
    opacity: 0.5,
  },
  actionButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#374151',
  },
  actionButtonTextDisabled: {
    color: '#9CA3AF',
  },
  uploadProgressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 12,
    padding: 12,
    backgroundColor: '#EFF6FF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#DBEAFE',
  },
  uploadProgressText: {
    fontSize: 14,
    color: '#3B82F6',
    fontWeight: '600',
    flex: 1,
  },
  addButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#3B82F6',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyText: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
  },
  filterContainer: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  filterContent: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  searchContainer: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  searchRow: {
    flexDirection: 'row',
    gap: 8,
  },
  searchInputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: '#111827',
    padding: 0,
  },
  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  filterButtonActive: {
    backgroundColor: '#3B82F6',
    borderColor: '#3B82F6',
  },
  filterButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  filterButtonTextActive: {
    color: '#FFFFFF',
  },
  activeFilterIndicator: {
    backgroundColor: '#F9FAFB',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  activeFilterText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#3B82F6',
  },
  sortContainer: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    gap: 8,
  },
  sortButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    gap: 4,
  },
  sortButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6B7280',
  },
  listContent: {
    padding: 16,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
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
    marginBottom: 12,
  },
  cardReference: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
  },
  cardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconButton: {
    padding: 4,
  },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    fontSize: 12,
    fontWeight: '600',
  },
  badgeInProgress: {
    backgroundColor: '#DBEAFE',
    color: '#1E40AF',
  },
  badgeCompleted: {
    backgroundColor: '#D1FAE5',
    color: '#065F46',
  },
  badgePending: {
    backgroundColor: '#FEF3C7',
    color: '#92400E',
  },
  badgeCapital: {
    backgroundColor: '#E0E7FF',
    color: '#3730A3',
  },
  badgeDefault: {
    backgroundColor: '#F3F4F6',
    color: '#6B7280',
  },
  cardRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  cardLabel: {
    fontSize: 14,
    color: '#6B7280',
  },
  cardValue: {
    fontSize: 14,
    color: '#111827',
    fontWeight: '500',
  },
  cardValueBold: {
    fontSize: 14,
    color: '#111827',
    fontWeight: '700',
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
    maxHeight: '85%',
    minHeight: '70%',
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
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
  },
  modalScroll: {
    padding: 20,
  },
  formRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  formGroup: {
    flex: 1,
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#111827',
    backgroundColor: '#FFFFFF',
  },
  pickerContainer: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },
  picker: {
    height: 48,
    fontSize: 16,
    color: '#111827',
  },
  statusOption: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  statusOptionActive: {
    backgroundColor: '#3B82F6',
    borderColor: '#3B82F6',
  },
  statusOptionText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  statusOptionTextActive: {
    color: '#FFFFFF',
  },
  saveButton: {
    backgroundColor: '#3B82F6',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 32,
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  deleteModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  deleteModalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 400,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 5,
  },
  deleteModalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 12,
  },
  deleteModalMessage: {
    fontSize: 15,
    color: '#6B7280',
    lineHeight: 22,
    marginBottom: 24,
  },
  deleteModalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    padding: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  cancelButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#374151',
  },
  deleteButton: {
    flex: 1,
    backgroundColor: '#EF4444',
    borderRadius: 8,
    padding: 14,
    alignItems: 'center',
  },
  deleteButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  calendarButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: '#EFF6FF',
  },
  calendarButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#3B82F6',
  },
  dateDisplayButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: 8,
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  dateDisplayText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    flex: 1,
  },
  datePickerModal: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
  },
  calendarModal: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    margin: 20,
    padding: 16,
    width: '90%',
  },
  datePickerScroll: {
    padding: 20,
  },
  datePickerSection: {
    marginBottom: 24,
  },
  datePickerLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 12,
  },
  datePickerGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  datePickerItem: {
    width: '14%',
    aspectRatio: 1,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
    borderWidth: 2,
    borderColor: '#E5E7EB',
  },
  datePickerItemActive: {
    backgroundColor: '#DBEAFE',
    borderColor: '#3B82F6',
  },
  datePickerItemText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  datePickerItemTextActive: {
    color: '#3B82F6',
  },
  datePickerDoneButton: {
    backgroundColor: '#3B82F6',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  datePickerDoneButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
