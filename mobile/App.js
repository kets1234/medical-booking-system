import * as DocumentPicker from 'expo-document-picker';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

const API_BASE_URL = 'http://localhost:5000/api';

const patientTabs = ['Dashboard', 'Doctors', 'Book', 'Appointments', 'Documents'];
const doctorTabs = ['Dashboard', 'Appointments', 'Records'];

const statusColor = {
  pending: '#8a5a00',
  confirmed: '#075985',
  completed: '#16703b',
  cancelled: '#b42318',
  rescheduled: '#7c3aed',
  no_show: '#6b7280',
};

const formatDate = (value) => (value ? new Date(value).toLocaleDateString() : '');

export default function App() {
  const [token, setToken] = useState('');
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState('Dashboard');
  const [loginRole, setLoginRole] = useState('patient');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [services, setServices] = useState([]);
  const [search, setSearch] = useState('');
  const [appointmentSearch, setAppointmentSearch] = useState('');
  const [appointmentStatusFilter, setAppointmentStatusFilter] = useState('');
  const [appointmentDateFilter, setAppointmentDateFilter] = useState('');
  const [appointmentPage, setAppointmentPage] = useState(1);
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [bookingDoctor, setBookingDoctor] = useState(null);
  const [bookingService, setBookingService] = useState(null);
  const [bookingDate, setBookingDate] = useState('');
  const [bookingSlots, setBookingSlots] = useState([]);
  const [bookingSlot, setBookingSlot] = useState(null);
  const [bookingReason, setBookingReason] = useState('');
  const [patientSearch, setPatientSearch] = useState('');
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [patientHistory, setPatientHistory] = useState([]);
  const [recordNotes, setRecordNotes] = useState('');
  const [recordDiagnosis, setRecordDiagnosis] = useState('');
  const [recordPrescription, setRecordPrescription] = useState('');
  const [recordLabRequest, setRecordLabRequest] = useState('');
  const pageSize = 5;

  const request = async (path, options = {}) => {
    const headers = {
      ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...(options.headers || {}),
    };

    if (token) headers.Authorization = `Bearer ${token}`;

    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
    });
    const data = await response.json().catch(() => ({}));

    if (!response.ok) throw new Error(data.message || 'Request failed');
    return data;
  };

  const refreshDashboard = async () => {
    const [doctorData, appointmentData, documentData, serviceData] = await Promise.all([
      request('/doctors'),
      request('/appointments'),
      request('/medical-records'),
      request('/services'),
    ]);
    setDoctors(doctorData);
    setAppointments(appointmentData);
    setDocuments(documentData);
    setServices(serviceData.filter((service) => service.isActive !== false));
  };

  const login = async () => {
    setLoading(true);
    try {
      const data = await request(`/auth/login/${loginRole}`, {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setToken(data.token);
      setUser(data.user);
      setActiveTab('Dashboard');
    } catch (error) {
      Alert.alert('Login failed', error.message);
      setLoading(false);
      return;
    }
    setLoading(false);
  };

  useEffect(() => {
    loadAfterLogin();
  }, [token]);

  const loadAfterLogin = async () => {
    if (!token) return;
    setLoading(true);
    try {
      await refreshDashboard();
    } catch (error) {
      Alert.alert('Sync failed', error.message);
    } finally {
      setLoading(false);
    }
  };

  const filteredDoctors = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return doctors;
    return doctors.filter((doctor) => {
      const name = doctor.user?.name || '';
      const specialization = doctor.specialization || '';
      return `${name} ${specialization}`.toLowerCase().includes(term);
    });
  }, [doctors, search]);

  const filteredAppointments = useMemo(() => {
    const term = appointmentSearch.trim().toLowerCase();
    return appointments
      .filter((appointment) => {
        const haystack = [
          appointment.appointmentCode,
          appointment.doctor?.user?.name,
          appointment.service?.name,
          appointment.status,
        ]
          .join(' ')
          .toLowerCase();
        const matchesSearch = !term || haystack.includes(term);
        const matchesStatus = !appointmentStatusFilter || appointment.status === appointmentStatusFilter;
        const matchesDate =
          !appointmentDateFilter ||
          new Date(appointment.appointmentDate).toISOString().slice(0, 10) === appointmentDateFilter;
        return matchesSearch && matchesStatus && matchesDate;
      })
      .sort((a, b) => new Date(b.appointmentDate) - new Date(a.appointmentDate));
  }, [appointments, appointmentSearch, appointmentStatusFilter, appointmentDateFilter]);

  const pagedAppointments = useMemo(() => {
    const start = (appointmentPage - 1) * pageSize;
    return filteredAppointments.slice(start, start + pageSize);
  }, [filteredAppointments, appointmentPage]);

  const totalAppointmentPages = Math.max(1, Math.ceil(filteredAppointments.length / pageSize));

  const todayAppointments = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return appointments.filter(
      (appointment) => new Date(appointment.appointmentDate).toISOString().slice(0, 10) === today
    );
  }, [appointments]);

  const doctorPatients = useMemo(() => {
    const byId = new Map();
    appointments.forEach((appointment) => {
      if (appointment.patient?._id) byId.set(appointment.patient._id, appointment.patient);
    });
    return Array.from(byId.values());
  }, [appointments]);

  const filteredDoctorPatients = useMemo(() => {
    const term = patientSearch.trim().toLowerCase();
    if (!term) return doctorPatients;
    return doctorPatients.filter((patient) =>
      `${patient.name || ''} ${patient.email || ''}`.toLowerCase().includes(term)
    );
  }, [doctorPatients, patientSearch]);

  const resetAppointmentFilters = () => {
    setAppointmentSearch('');
    setAppointmentStatusFilter('');
    setAppointmentDateFilter('');
    setAppointmentPage(1);
    setSelectedAppointment(null);
  };

  const loadBookingSlots = async () => {
    if (!bookingDoctor || !bookingDate) {
      Alert.alert('Missing selection', 'Select a doctor and date first.');
      return;
    }

    setLoading(true);
    try {
      const data = await request(`/schedules/available?doctor=${bookingDoctor._id}&date=${bookingDate}`);
      setBookingSlots(data.slots || []);
      setBookingSlot(null);
      if (!data.slots?.length) Alert.alert('No slots', 'No available slots for this date.');
    } catch (error) {
      Alert.alert('Slots failed', error.message);
    } finally {
      setLoading(false);
    }
  };

  const bookAppointment = async () => {
    if (!bookingDoctor || !bookingService || !bookingDate || !bookingSlot) {
      Alert.alert('Complete booking', 'Select doctor, service, date, and time slot.');
      return;
    }

    setLoading(true);
    try {
      const appointment = await request('/appointments', {
        method: 'POST',
        body: JSON.stringify({
          doctor: bookingDoctor._id,
          service: bookingService._id,
          appointmentDate: bookingDate,
          schedule: bookingSlot.schedule,
          startTime: bookingSlot.startTime,
          reason: bookingReason,
        }),
      });
      await refreshDashboard();
      setBookingDoctor(null);
      setBookingService(null);
      setBookingDate('');
      setBookingSlots([]);
      setBookingSlot(null);
      setBookingReason('');
      Alert.alert('Appointment booked', `Your code is ${appointment.appointmentCode}`);
      setActiveTab('Appointments');
    } catch (error) {
      Alert.alert('Booking failed', error.message);
    } finally {
      setLoading(false);
    }
  };

  const cancelAppointment = async (appointment) => {
    setLoading(true);
    try {
      await request(`/appointments/${appointment._id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'cancelled', note: 'Cancelled by patient mobile app' }),
      });
      await refreshDashboard();
      Alert.alert('Appointment cancelled', appointment.appointmentCode);
    } catch (error) {
      Alert.alert('Cancel failed', error.message);
    } finally {
      setLoading(false);
    }
  };

  const updateAppointmentStatus = async (appointment, status) => {
    setLoading(true);
    try {
      await request(`/appointments/${appointment._id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status, note: `Marked ${status} from mobile app` }),
      });
      await refreshDashboard();
      Alert.alert('Status updated', `${appointment.appointmentCode} is now ${status}`);
    } catch (error) {
      Alert.alert('Status update failed', error.message);
    } finally {
      setLoading(false);
    }
  };

  const viewAppointmentDetails = (appointment) => {
    setSelectedAppointment(appointment);
  };

  const rescheduleAppointment = async (appointment) => {
    if (!rescheduleDate) {
      Alert.alert('Date required', 'Enter a new date as YYYY-MM-DD before rescheduling.');
      return;
    }

    setLoading(true);
    try {
      const available = await request(
        `/schedules/available?doctor=${appointment.doctor._id}&date=${rescheduleDate}`
      );
      const nextSlot = available.slots[0];

      if (!nextSlot) {
        Alert.alert('No slots', 'No available slots for that date.');
        return;
      }

      await request(`/appointments/${appointment._id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: 'rescheduled',
          appointmentDate: rescheduleDate,
          startTime: nextSlot.startTime,
          schedule: nextSlot.schedule,
          note: 'Rescheduled by patient mobile app',
        }),
      });
      await refreshDashboard();
      Alert.alert('Appointment rescheduled', `${nextSlot.startTime} on ${rescheduleDate}`);
    } catch (error) {
      Alert.alert('Reschedule failed', error.message);
    } finally {
      setLoading(false);
    }
  };

  const uploadDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (result.canceled || !result.assets?.length) return;

      const file = result.assets[0];
      const formData = new FormData();
      formData.append('document', {
        uri: file.uri,
        name: file.name || 'medical-document',
        type: file.mimeType || 'application/octet-stream',
      });
      formData.append('notes', 'Uploaded from patient mobile app');

      setLoading(true);
      await request('/medical-records/upload', {
        method: 'POST',
        body: formData,
      });
      await refreshDashboard();
      Alert.alert('Uploaded', 'Medical document uploaded successfully.');
    } catch (error) {
      Alert.alert('Upload failed', error.message);
    } finally {
      setLoading(false);
    }
  };

  const loadPatientHistory = async (patient) => {
    setSelectedPatient(patient);
    setLoading(true);
    try {
      const records = await request(`/medical-records?patient=${patient._id}`);
      setPatientHistory(records);
    } catch (error) {
      Alert.alert('History failed', error.message);
    } finally {
      setLoading(false);
    }
  };

  const addMedicalRecord = async () => {
    if (!selectedPatient) {
      Alert.alert('Select patient', 'Select a patient before adding a record.');
      return;
    }

    setLoading(true);
    try {
      await request('/medical-records', {
        method: 'POST',
        body: JSON.stringify({
          patient: selectedPatient._id,
          notes: recordNotes,
          diagnosis: recordDiagnosis,
          prescription: recordPrescription,
          labRequest: recordLabRequest,
        }),
      });
      setRecordNotes('');
      setRecordDiagnosis('');
      setRecordPrescription('');
      setRecordLabRequest('');
      await loadPatientHistory(selectedPatient);
      Alert.alert('Record added', 'Patient medical record saved.');
    } catch (error) {
      Alert.alert('Record failed', error.message);
    } finally {
      setLoading(false);
    }
  };

  const deleteDocument = async (record) => {
    setLoading(true);
    try {
      await request(`/medical-records/${record._id}`, { method: 'DELETE' });
      await refreshDashboard();
      Alert.alert('Deleted', 'Document deleted.');
    } catch (error) {
      Alert.alert('Delete failed', error.message);
    } finally {
      setLoading(false);
    }
  };

  const downloadDocument = async (attachment) => {
    if (!attachment) return;
    const url = attachment.startsWith('http')
      ? attachment
      : `${API_BASE_URL.replace('/api', '')}${attachment}`;
    const canOpen = await Linking.canOpenURL(url);
    if (canOpen) {
      Linking.openURL(url);
    } else {
      Alert.alert('Download unavailable', url);
    }
  };

  if (!token) {
    return (
      <SafeAreaView style={styles.screen}>
        <StatusBar style="dark" />
        <View style={styles.loginPanel}>
          <Text style={styles.kicker}>Patient mobile</Text>
          <Text style={styles.title}>Medical Booking</Text>
          <Text style={styles.subtitle}>Sign in as a patient or doctor to manage your portal.</Text>
          <View style={styles.roleSwitch}>
            <TouchableOpacity
              onPress={() => setLoginRole('patient')}
              style={[styles.roleButton, loginRole === 'patient' && styles.activeRoleButton]}
            >
              <Text style={[styles.roleButtonText, loginRole === 'patient' && styles.activeRoleButtonText]}>
                Patient
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setLoginRole('doctor')}
              style={[styles.roleButton, loginRole === 'doctor' && styles.activeRoleButton]}
            >
              <Text style={[styles.roleButtonText, loginRole === 'doctor' && styles.activeRoleButtonText]}>
                Doctor
              </Text>
            </TouchableOpacity>
          </View>
          <TextInput
            autoCapitalize="none"
            keyboardType="email-address"
            onChangeText={setEmail}
            placeholder="Email"
            style={styles.input}
            value={email}
          />
          <TextInput
            onChangeText={setPassword}
            placeholder="Password"
            secureTextEntry
            style={styles.input}
            value={password}
          />
          <TouchableOpacity disabled={loading} onPress={login} style={styles.primaryButton}>
          <Text style={styles.primaryButtonText}>{loading ? 'Signing in...' : `Sign in as ${loginRole}`}</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <View>
          <Text style={styles.kicker}>{user?.role === 'doctor' ? 'Doctor portal' : 'Patient dashboard'}</Text>
          <Text style={styles.heading}>{user?.name || 'Patient'}</Text>
        </View>
        <TouchableOpacity onPress={loadAfterLogin} style={styles.secondaryButton}>
          <Text style={styles.secondaryButtonText}>Refresh</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.tabs}>
        {(user?.role === 'doctor' ? doctorTabs : patientTabs).map((tab) => (
          <TouchableOpacity
            key={tab}
            onPress={() => setActiveTab(tab)}
            style={[styles.tab, activeTab === tab && styles.activeTab]}
          >
            <Text style={[styles.tabText, activeTab === tab && styles.activeTabText]}>{tab}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading && <ActivityIndicator color="#0f766e" style={styles.loader} />}

      <ScrollView contentContainerStyle={styles.content}>
        {activeTab === 'Dashboard' && (
          <View style={styles.grid}>
            {user?.role === 'doctor' ? (
              <>
                <SummaryCard label="Today's appointments" value={todayAppointments.length} />
                <SummaryCard label="All appointments" value={appointments.length} />
                <SummaryCard
                  label="Pending"
                  value={appointments.filter((item) => item.status === 'pending').length}
                />
                <SummaryCard
                  label="Completed"
                  value={appointments.filter((item) => item.status === 'completed').length}
                />
                <View style={styles.fullWidth}>
                  <Text style={styles.sectionTitle}>Today</Text>
                  {todayAppointments.map((appointment) => (
                    <View key={appointment._id} style={styles.card}>
                      <Text style={styles.cardTitle}>{appointment.appointmentCode}</Text>
                      <Text>{appointment.patient?.name || 'Patient'}</Text>
                      <Text style={styles.muted}>{appointment.startTime} - {appointment.endTime}</Text>
                      <Text style={styles.muted}>{appointment.status}</Text>
                    </View>
                  ))}
                </View>
              </>
            ) : (
              <>
                <SummaryCard label="Doctors" value={doctors.length} />
                <SummaryCard label="Appointments" value={appointments.length} />
                <SummaryCard
                  label="Pending"
                  value={appointments.filter((item) => item.status === 'pending').length}
                />
                <SummaryCard
                  label="Completed"
                  value={appointments.filter((item) => item.status === 'completed').length}
                />
                <SummaryCard label="Documents" value={documents.length} />
              </>
            )}
          </View>
        )}

        {activeTab === 'Doctors' && user?.role === 'patient' && (
          <View style={styles.section}>
            <TextInput
              onChangeText={setSearch}
              placeholder="Search doctor or specialization"
              style={styles.input}
              value={search}
            />
            {filteredDoctors.map((doctor) => (
              <View key={doctor._id} style={styles.card}>
                <Text style={styles.cardTitle}>{doctor.user?.name || 'Doctor'}</Text>
                <Text style={styles.muted}>{doctor.specialization}</Text>
                <Text>{doctor.bio || 'No profile bio yet.'}</Text>
                <Text style={styles.muted}>Fee: {Number(doctor.consultationFee || 0).toFixed(2)}</Text>
              </View>
            ))}
          </View>
        )}

        {activeTab === 'Book' && user?.role === 'patient' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Select doctor</Text>
            {doctors.map((doctor) => (
              <TouchableOpacity
                key={doctor._id}
                onPress={() => {
                  setBookingDoctor(doctor);
                  setBookingSlots([]);
                  setBookingSlot(null);
                }}
                style={[styles.choiceCard, bookingDoctor?._id === doctor._id && styles.selectedChoice]}
              >
                <Text style={styles.cardTitle}>{doctor.user?.name || 'Doctor'}</Text>
                <Text style={styles.muted}>{doctor.specialization}</Text>
              </TouchableOpacity>
            ))}

            <Text style={styles.sectionTitle}>Select service</Text>
            {services.map((service) => (
              <TouchableOpacity
                key={service._id}
                onPress={() => setBookingService(service)}
                style={[styles.choiceCard, bookingService?._id === service._id && styles.selectedChoice]}
              >
                <Text style={styles.cardTitle}>{service.name}</Text>
                <Text style={styles.muted}>{Number(service.price || 0).toFixed(2)}</Text>
              </TouchableOpacity>
            ))}

            <TextInput
              onChangeText={(value) => {
                setBookingDate(value);
                setBookingSlots([]);
                setBookingSlot(null);
              }}
              placeholder="Appointment date YYYY-MM-DD"
              style={styles.input}
              value={bookingDate}
            />
            <TouchableOpacity onPress={loadBookingSlots} style={styles.secondaryButton}>
              <Text style={styles.secondaryButtonText}>Load available slots</Text>
            </TouchableOpacity>

            {bookingSlots.map((slot) => (
              <TouchableOpacity
                key={`${slot.schedule}-${slot.startTime}`}
                onPress={() => setBookingSlot(slot)}
                style={[styles.choiceCard, bookingSlot?.startTime === slot.startTime && styles.selectedChoice]}
              >
                <Text style={styles.cardTitle}>{slot.startTime} - {slot.endTime}</Text>
              </TouchableOpacity>
            ))}

            <TextInput
              onChangeText={setBookingReason}
              placeholder="Reason for visit"
              style={styles.input}
              value={bookingReason}
            />
            <TouchableOpacity onPress={bookAppointment} style={styles.primaryButton}>
              <Text style={styles.primaryButtonText}>Book appointment</Text>
            </TouchableOpacity>
          </View>
        )}

        {activeTab === 'Appointments' && (
          <View style={styles.section}>
            <TextInput
              onChangeText={(value) => {
                setAppointmentSearch(value);
                setAppointmentPage(1);
              }}
              placeholder="Search code, doctor, service"
              style={styles.input}
              value={appointmentSearch}
            />
            <TextInput
              onChangeText={(value) => {
                setAppointmentStatusFilter(value);
                setAppointmentPage(1);
              }}
              placeholder="Filter status, e.g. pending"
              style={styles.input}
              value={appointmentStatusFilter}
            />
            <TextInput
              onChangeText={(value) => {
                setAppointmentDateFilter(value);
                setAppointmentPage(1);
              }}
              placeholder="Filter date YYYY-MM-DD"
              style={styles.input}
              value={appointmentDateFilter}
            />
            <TouchableOpacity onPress={resetAppointmentFilters} style={styles.secondaryButton}>
              <Text style={styles.secondaryButtonText}>Clear appointment filters</Text>
            </TouchableOpacity>
            <TextInput
              onChangeText={setRescheduleDate}
              placeholder="Reschedule date YYYY-MM-DD"
              style={styles.input}
              value={rescheduleDate}
            />
            {selectedAppointment && (
              <View style={styles.detailBox}>
                <Text style={styles.cardTitle}>{selectedAppointment.appointmentCode}</Text>
                <Text>Doctor: {selectedAppointment.doctor?.user?.name || 'Doctor'}</Text>
                <Text>Service: {selectedAppointment.service?.name || 'Service'}</Text>
                <Text>Date: {formatDate(selectedAppointment.appointmentDate)}</Text>
                <Text>Time: {selectedAppointment.startTime} - {selectedAppointment.endTime}</Text>
                <Text>Status: {selectedAppointment.status}</Text>
                <Text>Reason: {selectedAppointment.reason || 'No reason provided'}</Text>
              </View>
            )}
            {pagedAppointments.map((appointment) => (
              <View key={appointment._id} style={styles.card}>
                <View style={styles.cardRow}>
                  <Text style={styles.cardTitle}>{appointment.appointmentCode}</Text>
                  <Text style={[styles.status, { color: statusColor[appointment.status] || '#111827' }]}>
                    {appointment.status}
                  </Text>
                </View>
                <Text>{appointment.doctor?.user?.name || 'Doctor'}</Text>
                <Text style={styles.muted}>
                  {formatDate(appointment.appointmentDate)} at {appointment.startTime}
                </Text>
                <Text style={styles.muted}>{appointment.service?.name}</Text>
                <TouchableOpacity
                  onPress={() => viewAppointmentDetails(appointment)}
                  style={styles.secondaryButton}
                >
                  <Text style={styles.secondaryButtonText}>View details</Text>
                </TouchableOpacity>
                {['pending', 'confirmed', 'rescheduled'].includes(appointment.status) && (
                  <View style={styles.cardActions}>
                    {user?.role === 'doctor' ? (
                      <>
                        {appointment.status === 'pending' && (
                          <TouchableOpacity
                            onPress={() => updateAppointmentStatus(appointment, 'confirmed')}
                            style={styles.secondaryButton}
                          >
                            <Text style={styles.secondaryButtonText}>Confirm</Text>
                          </TouchableOpacity>
                        )}
                        {appointment.status === 'confirmed' && (
                          <TouchableOpacity
                            onPress={() => updateAppointmentStatus(appointment, 'completed')}
                            style={styles.secondaryButton}
                          >
                            <Text style={styles.secondaryButtonText}>Complete</Text>
                          </TouchableOpacity>
                        )}
                        <TouchableOpacity
                          onPress={() => updateAppointmentStatus(appointment, 'no_show')}
                          style={styles.secondaryButton}
                        >
                          <Text style={styles.secondaryButtonText}>No-show</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          onPress={() => updateAppointmentStatus(appointment, 'cancelled')}
                          style={styles.dangerButton}
                        >
                          <Text style={styles.dangerButtonText}>Cancel</Text>
                        </TouchableOpacity>
                      </>
                    ) : (
                      <>
                        <TouchableOpacity
                          onPress={() => cancelAppointment(appointment)}
                          style={styles.dangerButton}
                        >
                          <Text style={styles.dangerButtonText}>Cancel</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          onPress={() => rescheduleAppointment(appointment)}
                          style={styles.secondaryButton}
                        >
                          <Text style={styles.secondaryButtonText}>Reschedule</Text>
                        </TouchableOpacity>
                      </>
                    )}
                  </View>
                )}
              </View>
            ))}
            <View style={styles.pagination}>
              <TouchableOpacity
                disabled={appointmentPage <= 1}
                onPress={() => setAppointmentPage((page) => Math.max(1, page - 1))}
                style={styles.secondaryButton}
              >
                <Text style={styles.secondaryButtonText}>Previous</Text>
              </TouchableOpacity>
              <Text style={styles.muted}>Page {appointmentPage} of {totalAppointmentPages}</Text>
              <TouchableOpacity
                disabled={appointmentPage >= totalAppointmentPages}
                onPress={() => setAppointmentPage((page) => Math.min(totalAppointmentPages, page + 1))}
                style={styles.secondaryButton}
              >
                <Text style={styles.secondaryButtonText}>Next</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {activeTab === 'Records' && user?.role === 'doctor' && (
          <View style={styles.section}>
            <TextInput
              onChangeText={setPatientSearch}
              placeholder="Search patient name or email"
              style={styles.input}
              value={patientSearch}
            />
            {filteredDoctorPatients.map((patient) => (
              <TouchableOpacity
                key={patient._id}
                onPress={() => loadPatientHistory(patient)}
                style={[styles.choiceCard, selectedPatient?._id === patient._id && styles.selectedChoice]}
              >
                <Text style={styles.cardTitle}>{patient.name || 'Patient'}</Text>
                <Text style={styles.muted}>{patient.email}</Text>
                <Text style={styles.muted}>{patient.phone}</Text>
              </TouchableOpacity>
            ))}

            {selectedPatient && (
              <View style={styles.detailBox}>
                <Text style={styles.cardTitle}>Patient profile</Text>
                <Text>{selectedPatient.name}</Text>
                <Text style={styles.muted}>{selectedPatient.email}</Text>
                <Text style={styles.muted}>{selectedPatient.phone || 'No phone'}</Text>
              </View>
            )}

            <Text style={styles.sectionTitle}>Add consultation record</Text>
            <TextInput onChangeText={setRecordNotes} placeholder="Consultation notes" style={styles.input} value={recordNotes} />
            <TextInput onChangeText={setRecordDiagnosis} placeholder="Diagnosis" style={styles.input} value={recordDiagnosis} />
            <TextInput onChangeText={setRecordPrescription} placeholder="Prescription" style={styles.input} value={recordPrescription} />
            <TextInput onChangeText={setRecordLabRequest} placeholder="Lab request" style={styles.input} value={recordLabRequest} />
            <TouchableOpacity onPress={addMedicalRecord} style={styles.primaryButton}>
              <Text style={styles.primaryButtonText}>Save medical record</Text>
            </TouchableOpacity>

            <Text style={styles.sectionTitle}>Patient history</Text>
            {patientHistory.map((record) => (
              <View key={record._id} style={styles.card}>
                <Text style={styles.cardTitle}>{formatDate(record.createdAt)}</Text>
                <Text>Diagnosis: {record.diagnosis || 'None'}</Text>
                <Text>Notes: {record.notes || 'None'}</Text>
                <Text style={styles.muted}>
                  Prescription: {record.prescriptions?.map((item) => item.medication).join(', ') || 'None'}
                </Text>
                <Text style={styles.muted}>
                  Lab: {record.labRequests?.map((item) => item.testName).join(', ') || 'None'}
                </Text>
              </View>
            ))}
          </View>
        )}

        {activeTab === 'Documents' && user?.role === 'patient' && (
          <View style={styles.section}>
            <TouchableOpacity onPress={uploadDocument} style={styles.primaryButton}>
              <Text style={styles.primaryButtonText}>Upload medical document</Text>
            </TouchableOpacity>
            {documents.map((record) => (
              <View key={record._id} style={styles.card}>
                <Text style={styles.cardTitle}>Medical document</Text>
                <Text style={styles.muted}>{formatDate(record.createdAt)}</Text>
                <Text>{record.notes || 'Uploaded document'}</Text>
                <Text style={styles.muted}>{record.attachments?.join(', ')}</Text>
                <View style={styles.cardActions}>
                  <TouchableOpacity
                    onPress={() => downloadDocument(record.attachments?.[0])}
                    style={styles.secondaryButton}
                  >
                    <Text style={styles.secondaryButtonText}>Download</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => deleteDocument(record)} style={styles.dangerButton}>
                    <Text style={styles.dangerButtonText}>Delete</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function SummaryCard({ label, value }) {
  return (
    <View style={styles.summaryCard}>
      <Text style={styles.summaryValue}>{value}</Text>
      <Text style={styles.muted}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#f5f7fb',
  },
  loginPanel: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  header: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderBottomColor: '#d8dee8',
    borderBottomWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 18,
  },
  kicker: {
    color: '#0f766e',
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  title: {
    color: '#111827',
    fontSize: 34,
    fontWeight: '800',
    marginBottom: 8,
  },
  heading: {
    color: '#111827',
    fontSize: 22,
    fontWeight: '800',
  },
  subtitle: {
    color: '#4b5563',
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 20,
  },
  input: {
    backgroundColor: '#ffffff',
    borderColor: '#d1d5db',
    borderRadius: 8,
    borderWidth: 1,
    fontSize: 15,
    marginBottom: 12,
    minHeight: 46,
    paddingHorizontal: 12,
  },
  roleSwitch: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  roleButton: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderColor: '#d1d5db',
    borderRadius: 8,
    borderWidth: 1,
    flex: 1,
    minHeight: 42,
    justifyContent: 'center',
  },
  activeRoleButton: {
    backgroundColor: '#e6fffb',
    borderColor: '#0f766e',
  },
  roleButtonText: {
    color: '#374151',
    fontWeight: '800',
  },
  activeRoleButtonText: {
    color: '#0f766e',
  },
  tabs: {
    backgroundColor: '#ffffff',
    flexDirection: 'row',
    gap: 8,
    padding: 10,
  },
  tab: {
    borderColor: '#d1d5db',
    borderRadius: 8,
    borderWidth: 1,
    flex: 1,
    paddingVertical: 9,
  },
  activeTab: {
    backgroundColor: '#e6fffb',
    borderColor: '#0f766e',
  },
  tabText: {
    color: '#374151',
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },
  activeTabText: {
    color: '#0f766e',
  },
  content: {
    padding: 16,
    paddingBottom: 48,
  },
  loader: {
    marginTop: 10,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  fullWidth: {
    gap: 12,
    width: '100%',
  },
  section: {
    gap: 12,
  },
  sectionTitle: {
    color: '#111827',
    fontSize: 16,
    fontWeight: '800',
    marginTop: 4,
  },
  summaryCard: {
    backgroundColor: '#ffffff',
    borderColor: '#d8dee8',
    borderRadius: 8,
    borderWidth: 1,
    padding: 16,
    width: '47%',
  },
  summaryValue: {
    color: '#111827',
    fontSize: 28,
    fontWeight: '800',
  },
  card: {
    backgroundColor: '#ffffff',
    borderColor: '#d8dee8',
    borderRadius: 8,
    borderWidth: 1,
    gap: 6,
    padding: 14,
  },
  choiceCard: {
    backgroundColor: '#ffffff',
    borderColor: '#d8dee8',
    borderRadius: 8,
    borderWidth: 1,
    gap: 4,
    padding: 12,
  },
  selectedChoice: {
    backgroundColor: '#e6fffb',
    borderColor: '#0f766e',
  },
  detailBox: {
    backgroundColor: '#eef6f4',
    borderColor: '#d8dee8',
    borderRadius: 8,
    borderWidth: 1,
    gap: 4,
    padding: 14,
  },
  cardRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  cardTitle: {
    color: '#111827',
    fontSize: 16,
    fontWeight: '800',
  },
  muted: {
    color: '#5f6b7a',
  },
  status: {
    fontWeight: '800',
  },
  cardActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  pagination: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'space-between',
  },
  primaryButton: {
    alignItems: 'center',
    backgroundColor: '#0f766e',
    borderRadius: 8,
    minHeight: 46,
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  primaryButtonText: {
    color: '#ffffff',
    fontWeight: '800',
  },
  secondaryButton: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderColor: '#d1d5db',
    borderRadius: 8,
    borderWidth: 1,
    minHeight: 38,
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  secondaryButtonText: {
    color: '#111827',
    fontWeight: '800',
  },
  dangerButton: {
    alignItems: 'center',
    backgroundColor: '#fff1f0',
    borderColor: '#ffd4d0',
    borderRadius: 8,
    borderWidth: 1,
    minHeight: 38,
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  dangerButtonText: {
    color: '#b42318',
    fontWeight: '800',
  },
});
