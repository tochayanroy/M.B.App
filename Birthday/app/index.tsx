import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useState } from 'react';
import {
	Animated,
	Dimensions,
	Easing,
	FlatList,
	Modal,
	ScrollView,
	StatusBar,
	StyleSheet,
	Text,
	TextInput,
	TouchableOpacity,
	View
} from 'react-native';

const { width, height } = Dimensions.get('window');
const isSmallDevice = width < 375;
const isTablet = width > 768;

const HomeScreen = () => {
	const [birthdays, setBirthdays] = useState([]);
	const [modalVisible, setModalVisible] = useState(false);
	const [selectedDate, setSelectedDate] = useState(new Date());
	const [showDatePicker, setShowDatePicker] = useState(false);
	const [name, setName] = useState('');
	const [year, setYear] = useState('');
	const [relationship, setRelationship] = useState('বন্ধু');
	const [searchQuery, setSearchQuery] = useState('');
	const [scaleAnim] = useState(new Animated.Value(0));
	const [fadeAnim] = useState(new Animated.Value(0));

	useEffect(() => {
		startAnimation();
	}, []);

	const startAnimation = () => {
		Animated.parallel([
			Animated.timing(scaleAnim, {
				toValue: 1,
				duration: 1000,
				easing: Easing.elastic(1.2),
				useNativeDriver: true,
			}),
			Animated.timing(fadeAnim, {
				toValue: 1,
				duration: 800,
				easing: Easing.ease,
				useNativeDriver: true,
			})
		]).start();
	};

	// জন্মদিন পর্যন্ত দিন গণনা
	const calculateDaysUntilBirthday = (birthday) => {
		const today = new Date();
		const currentYear = today.getFullYear();

		const birthDate = new Date(birthday);
		birthDate.setFullYear(currentYear);

		if (birthDate < today) {
			birthDate.setFullYear(currentYear + 1);
		}

		const diffTime = birthDate.getTime() - today.getTime();
		const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

		return diffDays;
	};

	const handleDateChange = (event, selectedDate) => {
		setShowDatePicker(false);
		if (selectedDate) {
			setSelectedDate(selectedDate);
		}
	};

	const showDatepicker = () => {
		setShowDatePicker(true);
	};

	const formatDate = (date) => {
		return date.toLocaleDateString('bn-BD', {
			year: 'numeric',
			month: 'long',
			day: 'numeric'
		});
	};

	const formatDateForStorage = (date) => {
		const year = date.getFullYear();
		const month = String(date.getMonth() + 1).padStart(2, '0');
		const day = String(date.getDate()).padStart(2, '0');
		return `${year}-${month}-${day}`;
	};

	const handleAddBirthday = () => {
		if (!name || !year) {
			alert('দয়া করে নাম এবং জন্ম সাল পূরণ করুন');
			return;
		}

		const newBirthday = {
			id: Date.now().toString(),
			name: name,
			birthday: formatDateForStorage(selectedDate),
			year: parseInt(year),
			avatar: getRandomAvatar(),
			relationship: relationship
		};

		setBirthdays([...birthdays, newBirthday]);
		setName('');
		setYear('');
		setRelationship('বন্ধু');
		setSelectedDate(new Date());
		setModalVisible(false);
	};

	const getRandomAvatar = () => {
		const avatars = ['🎅', '👩', '👨', '👸', '🎩', '👦', '👧', '🧑', '👴', '👵'];
		return avatars[Math.floor(Math.random() * avatars.length)];
	};

	// জন্মদিন সাজানো
	const sortedBirthdays = [...birthdays]
		.filter(item =>
			item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
			item.relationship.toLowerCase().includes(searchQuery.toLowerCase())
		)
		.sort((a, b) => {
			const daysA = calculateDaysUntilBirthday(a.birthday);
			const daysB = calculateDaysUntilBirthday(b.birthday);
			return daysA - daysB;
		});

	const getGradientColors = (daysUntil) => {
		if (daysUntil === 0) return ['#ff0000ff', '#FF8E8E'];
		if (daysUntil <= 7) return ['#6e4910ff', '#f19000ff'];
		if (daysUntil <= 30) return ['#4ECDC4', '#66BB6A'];
		return ['#42A5F5', '#64B5F6'];
	};

	const getStatusIcon = (daysUntil) => {
		if (daysUntil === 0) return '🎉';
		if (daysUntil <= 7) return '🔥';
		if (daysUntil <= 30) return '⭐';
		return '📅';
	};

	const getStatusText = (daysUntil) => {
		if (daysUntil === 0) return 'আজ জন্মদিন!';
		if (daysUntil === 1) return 'আগামীকাল';
		if (daysUntil <= 7) return 'এই সপ্তাহে';
		if (daysUntil <= 30) return 'এই মাসে';
		return 'পরবর্তীতে';
	};

	const renderBirthdayItem = ({ item, index }) => {
		const daysUntil = calculateDaysUntilBirthday(item.birthday);
		const today = new Date();
		const birthDate = new Date(item.birthday);
		const age = today.getFullYear() - item.year;
		const nextBirthdayYear = today.getFullYear() + (birthDate < today ? 1 : 0);
		const nextBirthday = new Date(nextBirthdayYear, birthDate.getMonth(), birthDate.getDate());

		return (
			<Animated.View
				style={[
					styles.birthdayCard,
					{
						transform: [{
							translateY: scaleAnim.interpolate({
								inputRange: [0, 1],
								outputRange: [100, 0]
							})
						}],
						opacity: fadeAnim
					}
				]}
			>
				<LinearGradient
					colors={getGradientColors(daysUntil)}
					style={styles.gradient}
					start={{ x: 0, y: 0 }}
					end={{ x: 1, y: 1 }}
				>
					{/* Status Ribbon */}
					<View style={styles.statusRibbon}>
						<Text style={styles.statusRibbonText}>{getStatusText(daysUntil)}</Text>
					</View>

					<View style={styles.cardHeader}>
						<View style={styles.avatarContainer}>
							<Text style={styles.avatar}>{item.avatar}</Text>
						</View>
						<View style={styles.nameContainer}>
							<Text style={styles.name}>{item.name}</Text>
							<View style={styles.relationshipBadge}>
								<Text style={styles.relationshipText}>{item.relationship}</Text>
							</View>
						</View>
						<View style={styles.statusIcon}>
							<Text style={styles.statusIconText}>{getStatusIcon(daysUntil)}</Text>
						</View>
					</View>

					<View style={styles.cardBody}>
						<View style={styles.daysContainer}>
							<Text style={styles.daysNumber}>{daysUntil}</Text>
							<Text style={styles.daysLabel}>দিন বাকি</Text>
						</View>

						<View style={styles.detailsContainer}>
							<View style={styles.detailRow}>
								<Ionicons name="calendar" size={16} color="white" />
								<Text style={styles.detailText}>
									{new Date(item.birthday).toLocaleDateString('bn-BD', {
										day: 'numeric',
										month: 'long'
									})}
								</Text>
							</View>

							<View style={styles.detailRow}>
								<Ionicons name="cake" size={16} color="white" />
								<Text style={styles.detailText}>
									{age} বছর (পরের বার: {nextBirthdayYear})
								</Text>
							</View>

							<View style={styles.detailRow}>
								<Ionicons name="time" size={16} color="white" />
								<Text style={styles.detailText}>
									{nextBirthday.toLocaleDateString('bn-BD', {
										weekday: 'long',
										year: 'numeric',
										month: 'long',
										day: 'numeric'
									})}
								</Text>
							</View>
						</View>
					</View>

					{daysUntil === 0 && (
						<View style={styles.todayBadge}>
							<Text style={styles.todayText}>🎂 আজ জন্মদিন! 🎂</Text>
						</View>
					)}
				</LinearGradient>
			</Animated.View>
		);
	};

	const upcomingBirthdays = sortedBirthdays.filter(item =>
		calculateDaysUntilBirthday(item.birthday) <= 30
	);

	const statsData = [
		{ label: 'মোট', value: birthdays.length, icon: 'people' },
		{ label: 'এই মাসে', value: upcomingBirthdays.length, icon: 'calendar' },
		{ label: 'এই সপ্তাহে', value: sortedBirthdays.filter(item => calculateDaysUntilBirthday(item.birthday) <= 7).length, icon: 'flame' },
		{ label: 'আজ', value: sortedBirthdays.filter(item => calculateDaysUntilBirthday(item.birthday) === 0).length, icon: 'today' }
	];

	return (
		<View style={styles.container}>
			<StatusBar barStyle="light-content" backgroundColor="#002fffff" />
			<LinearGradient
				colors={['#002fffff', '#5171ffff']}
				style={styles.background}
			>
				{/* হেডার */}
				<Animated.View
					style={[
						styles.header,
						{
							opacity: fadeAnim,
							transform: [{
								translateY: fadeAnim.interpolate({
									inputRange: [0, 1],
									outputRange: [-50, 0]
								})
							}]
						}
					]}
				>
					<View style={styles.headerContent}>
						<View>
							<Text style={styles.title}>🎂 জন্মদিন ট্র্যাকার</Text>
							<Text style={styles.subtitle}>
								আপনার বিশেষ মানুষের জন্মদিন কখনো ভুলবেন না
							</Text>
						</View>
						<TouchableOpacity
							style={styles.addButton}
							onPress={() => setModalVisible(true)}
						>
							<Ionicons name="add" size={24} color="white" />
						</TouchableOpacity>
					</View>
				</Animated.View>

				{/* স্ট্যাটস গ্রিড */}
				<Animated.View
					style={[
						styles.statsContainer,
						{
							opacity: fadeAnim,
							transform: [{
								translateY: fadeAnim.interpolate({
									inputRange: [0, 1],
									outputRange: [30, 0]
								})
							}]
						}
					]}
				>
					<ScrollView
						horizontal
						showsHorizontalScrollIndicator={false}
						contentContainerStyle={styles.statsScrollContent}
					>
						{statsData.map((stat, index) => (
							<View key={index} style={styles.statCard}>
								<View style={styles.statIcon}>
									<Ionicons name={stat.icon} size={20} color="#667eea" />
								</View>
								<Text style={styles.statValue}>{stat.value}</Text>
								<Text style={styles.statLabel}>{stat.label}</Text>
							</View>
						))}
					</ScrollView>
				</Animated.View>

				{/* সার্চ বার */}
				<Animated.View
					style={[
						styles.searchContainer,
						{
							opacity: fadeAnim,
							transform: [{
								translateY: fadeAnim.interpolate({
									inputRange: [0, 1],
									outputRange: [20, 0]
								})
							}]
						}
					]}
				>
					<Ionicons name="search" size={20} color="#666" style={styles.searchIcon} />
					<TextInput
						style={styles.searchInput}
						placeholder="নাম বা সম্পর্ক দিয়ে খুঁজুন..."
						placeholderTextColor="#999"
						value={searchQuery}
						onChangeText={setSearchQuery}
					/>
					{searchQuery.length > 0 && (
						<TouchableOpacity onPress={() => setSearchQuery('')}>
							<Ionicons name="close-circle" size={20} color="#999" />
						</TouchableOpacity>
					)}
				</Animated.View>

				{/* জন্মদিনের তালিকা */}
				{sortedBirthdays.length === 0 ? (
					<Animated.View
						style={[
							styles.emptyState,
							{
								opacity: fadeAnim
							}
						]}
					>
						<Text style={styles.emptyEmoji}>🎁</Text>
						<Text style={styles.emptyTitle}>কোন জন্মদিন খুঁজে পাওয়া যায়নি</Text>
						<Text style={styles.emptySubtitle}>
							নতুন জন্মদিন যোগ করুন বা অন্য কিছু খুঁজুন
						</Text>
						<TouchableOpacity
							style={styles.emptyButton}
							onPress={() => setModalVisible(true)}
						>
							<Text style={styles.emptyButtonText}>নতুন যোগ করুন</Text>
						</TouchableOpacity>
					</Animated.View>
				) : (
					<FlatList
						data={sortedBirthdays}
						renderItem={renderBirthdayItem}
						keyExtractor={item => item.id}
						style={styles.list}
						showsVerticalScrollIndicator={false}
						contentContainerStyle={styles.listContent}
						ListHeaderComponent={
							<Text style={styles.listHeader}>
								জন্মদিনের তালিকা ({sortedBirthdays.length})
							</Text>
						}
					/>
				)}

				{/* জন্মদিন যোগ করার মডাল */}
				<Modal
					animationType="slide"
					transparent={true}
					visible={modalVisible}
					onRequestClose={() => setModalVisible(false)}
				>
					<BlurView intensity={90} tint="dark" style={styles.modalContainer}>
						<Animated.View
							style={[
								styles.modalContent,
								{
									transform: [{
										translateY: fadeAnim.interpolate({
											inputRange: [0, 1],
											outputRange: [100, 0]
										})
									}]
								}
							]}
						>
							<LinearGradient
								colors={['#667eea', '#764ba2']}
								style={styles.modalHeader}
							>
								<Text style={styles.modalTitle}>নতুন জন্মদিন যোগ করুন</Text>
								<TouchableOpacity
									onPress={() => setModalVisible(false)}
									style={styles.closeButton}
								>
									<Ionicons name="close" size={24} color="white" />
								</TouchableOpacity>
							</LinearGradient>

							<ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
								<View style={styles.inputGroup}>
									<Text style={styles.inputLabel}>নাম</Text>
									<TextInput
										style={styles.input}
										placeholder="পুরো নাম লিখুন"
										placeholderTextColor="#999"
										value={name}
										onChangeText={setName}
									/>
								</View>

								<View style={styles.inputGroup}>
									<Text style={styles.inputLabel}>জন্ম সাল</Text>
									<TextInput
										style={styles.input}
										placeholder="জন্ম সাল লিখুন"
										placeholderTextColor="#999"
										value={year}
										onChangeText={setYear}
										keyboardType="numeric"
									/>
								</View>

								<View style={styles.inputGroup}>
									<Text style={styles.inputLabel}>সম্পর্ক</Text>
									<ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.relationshipContainer}>
										{['বন্ধু', 'পরিবার', 'আত্মীয়', 'সহকর্মী', 'অন্যান্য'].map((rel) => (
											<TouchableOpacity
												key={rel}
												style={[
													styles.relationshipOption,
													relationship === rel && styles.relationshipOptionSelected
												]}
												onPress={() => setRelationship(rel)}
											>
												<Text style={[
													styles.relationshipOptionText,
													relationship === rel && styles.relationshipOptionTextSelected
												]}>
													{rel}
												</Text>
											</TouchableOpacity>
										))}
									</ScrollView>
								</View>

								<View style={styles.inputGroup}>
									<Text style={styles.inputLabel}>জন্ম তারিখ</Text>
									<TouchableOpacity
										style={styles.dateButton}
										onPress={showDatepicker}
									>
										<Ionicons name="calendar" size={20} color="#667eea" />
										<Text style={styles.dateButtonText}>
											{formatDate(selectedDate)}
										</Text>
									</TouchableOpacity>
								</View>

								{showDatePicker && (
									<DateTimePicker
										value={selectedDate}
										mode="date"
										display="spinner"
										onChange={handleDateChange}
										locale="bn-BD"
									/>
								)}

								<TouchableOpacity
									style={styles.saveButton}
									onPress={handleAddBirthday}
								>
									<LinearGradient
										colors={['#667eea', '#764ba2']}
										style={styles.saveButtonGradient}
									>
										<Text style={styles.saveButtonText}>সংরক্ষণ করুন</Text>
									</LinearGradient>
								</TouchableOpacity>
							</ScrollView>
						</Animated.View>
					</BlurView>
				</Modal>
			</LinearGradient>
		</View>
	);
};

const styles = StyleSheet.create({
	container: {
		flex: 1,
	},
	background: {
		flex: 1,
		padding: isSmallDevice ? 15 : 20,
		paddingTop: isSmallDevice ? 50 : 60,
	},
	header: {
		marginBottom: 20,
	},
	headerContent: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'flex-start',
	},
	title: {
		fontSize: isSmallDevice ? 24 : 28,
		fontWeight: 'bold',
		color: 'white',
		marginBottom: 5,
	},
	subtitle: {
		fontSize: isSmallDevice ? 14 : 16,
		color: '#ffffffff',
		maxWidth: '80%',
	},
	addButton: {
		width: isSmallDevice ? 44 : 50,
		height: isSmallDevice ? 44 : 50,
		borderRadius: isSmallDevice ? 22 : 25,
		backgroundColor: '#ff0000ff',
		justifyContent: 'center',
		alignItems: 'center',
	},
	statsContainer: {
		marginBottom: 20,
	},
	statsScrollContent: {
		paddingHorizontal: 5,
	},
	statCard: {
		backgroundColor: 'white',
		borderRadius: 16,
		padding: isSmallDevice ? 12 : 16,
		marginHorizontal: 6,
		minWidth: isSmallDevice ? 80 : 90,
		alignItems: 'center',
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.1,
		shadowRadius: 6,
		elevation: 3,
	},
	statIcon: {
		width: isSmallDevice ? 32 : 36,
		height: isSmallDevice ? 32 : 36,
		borderRadius: isSmallDevice ? 16 : 18,
		backgroundColor: 'rgba(102, 126, 234, 0.1)',
		justifyContent: 'center',
		alignItems: 'center',
		marginBottom: 8,
	},
	statValue: {
		fontSize: isSmallDevice ? 18 : 20,
		fontWeight: 'bold',
		color: '#333',
		marginBottom: 2,
	},
	statLabel: {
		fontSize: isSmallDevice ? 12 : 13,
		color: '#666',
		fontWeight: '600',
	},
	searchContainer: {
		flexDirection: 'row',
		alignItems: 'center',
		backgroundColor: 'white',
		borderRadius: 20,
		paddingHorizontal: 15,
		marginBottom: 20,
		height: 50,
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.1,
		shadowRadius: 8,
		elevation: 3,
	},
	searchIcon: {
		marginRight: 10,
	},
	searchInput: {
		flex: 1,
		fontSize: 16,
		color: '#333',
		fontFamily: 'System',
	},
	list: {
		flex: 1,
	},
	listContent: {
		paddingBottom: 100,
	},
	listHeader: {
		fontSize: 18,
		fontWeight: '600',
		color: 'white',
		marginBottom: 15,
		marginLeft: 5,
	},
	birthdayCard: {
		marginBottom: 15,
		borderRadius: 20,
		shadowColor: '#000',
		shadowOffset: {
			width: 0,
			height: 10,
		},
		shadowOpacity: 0.2,
		shadowRadius: 20,
		elevation: 10,
	},
	gradient: {
		borderRadius: 20,
		padding: 20,
		minHeight: 140,
		overflow: 'hidden',
	},
	statusRibbon: {
		position: 'absolute',
		top: 15,
		right: -25,
		backgroundColor: 'rgba(255,255,255,0.9)',
		paddingHorizontal: 25,
		paddingVertical: 4,
		transform: [{ rotate: '45deg' }],
	},
	statusRibbonText: {
		fontSize: 10,
		fontWeight: 'bold',
		color: '#333',
	},
	cardHeader: {
		flexDirection: 'row',
		alignItems: 'center',
		marginBottom: 15,
	},
	avatarContainer: {
		width: isSmallDevice ? 44 : 50,
		height: isSmallDevice ? 44 : 50,
		borderRadius: isSmallDevice ? 22 : 25,
		backgroundColor: 'rgba(255,255,255,0.2)',
		justifyContent: 'center',
		alignItems: 'center',
		marginRight: 15,
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.1,
		shadowRadius: 4,
		elevation: 2,
	},
	avatar: {
		fontSize: isSmallDevice ? 20 : 24,
	},
	nameContainer: {
		flex: 1,
	},
	name: {
		fontSize: isSmallDevice ? 18 : 20,
		fontWeight: 'bold',
		color: 'white',
		marginBottom: 5,
	},
	relationshipBadge: {
		backgroundColor: 'rgba(255,255,255,0.2)',
		paddingHorizontal: 8,
		paddingVertical: 2,
		borderRadius: 10,
		alignSelf: 'flex-start',
	},
	relationshipText: {
		fontSize: 12,
		color: 'white',
		fontWeight: '600',
	},
	statusIcon: {
		width: isSmallDevice ? 36 : 40,
		height: isSmallDevice ? 36 : 40,
		borderRadius: isSmallDevice ? 18 : 20,
		backgroundColor: 'rgba(255,255,255,0.2)',
		justifyContent: 'center',
		alignItems: 'center',
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.1,
		shadowRadius: 4,
		elevation: 2,
	},
	statusIconText: {
		fontSize: 16,
	},
	cardBody: {
		flexDirection: isSmallDevice ? 'column' : 'row',
		alignItems: isSmallDevice ? 'flex-start' : 'center',
	},
	daysContainer: {
		alignItems: 'center',
		marginRight: isSmallDevice ? 0 : 20,
		marginBottom: isSmallDevice ? 10 : 0,
		flexDirection: isSmallDevice ? 'row' : 'column',
	},
	daysNumber: {
		fontSize: isSmallDevice ? 28 : 32,
		fontWeight: 'bold',
		color: 'white',
		marginRight: isSmallDevice ? 8 : 0,
	},
	daysLabel: {
		fontSize: 14,
		color: 'rgba(255,255,255,0.8)',
		marginTop: isSmallDevice ? 0 : 2,
	},
	detailsContainer: {
		flex: 1,
	},
	detailRow: {
		flexDirection: 'row',
		alignItems: 'center',
		marginBottom: 6,
	},
	detailText: {
		color: 'white',
		marginLeft: 8,
		fontSize: isSmallDevice ? 11 : 12,
		flex: 1,
		lineHeight: 16,
	},
	todayBadge: {
		position: 'absolute',
		top: -8,
		alignSelf: 'center',
		backgroundColor: '#FFD700',
		paddingHorizontal: 15,
		paddingVertical: 6,
		borderRadius: 15,
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.2,
		shadowRadius: 4,
		elevation: 3,
	},
	todayText: {
		color: '#333',
		fontWeight: 'bold',
		fontSize: 12,
	},
	emptyState: {
		flex: 1,
		justifyContent: 'center',
		alignItems: 'center',
		paddingHorizontal: 40,
	},
	emptyEmoji: {
		fontSize: 64,
		marginBottom: 20,
	},
	emptyTitle: {
		fontSize: 20,
		fontWeight: 'bold',
		color: 'white',
		textAlign: 'center',
		marginBottom: 10,
	},
	emptySubtitle: {
		fontSize: 16,
		color: 'rgba(255,255,255,0.7)',
		textAlign: 'center',
		marginBottom: 25,
	},
	emptyButton: {
		backgroundColor: 'rgba(255,255,255,0.2)',
		paddingHorizontal: 25,
		paddingVertical: 12,
		borderRadius: 25,
	},
	emptyButtonText: {
		color: 'white',
		fontSize: 16,
		fontWeight: '600',
	},
	fabContainer: {
		position: 'absolute',
		right: 20,
		bottom: 30,
	},
	fab: {
		shadowColor: '#000',
		shadowOffset: {
			width: 0,
			height: 10,
		},
		shadowOpacity: 0.3,
		shadowRadius: 20,
		elevation: 10,
	},
	fabGradient: {
		width: 60,
		height: 60,
		borderRadius: 30,
		justifyContent: 'center',
		alignItems: 'center',
	},
	modalContainer: {
		flex: 1,
		justifyContent: 'flex-end',
	},
	modalContent: {
		width: '100%',
		borderTopLeftRadius: 25,
		borderTopRightRadius: 25,
		overflow: 'hidden',
		backgroundColor: 'white',
		maxHeight: '85%',
	},
	modalHeader: {
		padding: 20,
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'center',
	},
	modalTitle: {
		fontSize: 20,
		fontWeight: 'bold',
		color: 'white',
	},
	closeButton: {
		width: 30,
		height: 30,
		borderRadius: 15,
		backgroundColor: 'rgba(255,255,255,0.2)',
		justifyContent: 'center',
		alignItems: 'center',
	},
	modalBody: {
		padding: 20,
		maxHeight: height * 0.6,
	},
	inputGroup: {
		marginBottom: 20,
	},
	inputLabel: {
		fontSize: 16,
		fontWeight: '600',
		color: '#333',
		marginBottom: 8,
	},
	input: {
		borderWidth: 1,
		borderColor: '#e1e1e1',
		borderRadius: 12,
		padding: 15,
		fontSize: 16,
		backgroundColor: '#f8f8f8',
		color: '#333',
	},
	relationshipContainer: {
		flexDirection: 'row',
	},
	relationshipOption: {
		paddingHorizontal: 16,
		paddingVertical: 8,
		borderRadius: 20,
		backgroundColor: '#f0f0f0',
		marginRight: 10,
	},
	relationshipOptionSelected: {
		backgroundColor: '#667eea',
	},
	relationshipOptionText: {
		fontSize: 14,
		color: '#666',
		fontWeight: '500',
	},
	relationshipOptionTextSelected: {
		color: 'white',
	},
	dateButton: {
		flexDirection: 'row',
		alignItems: 'center',
		borderWidth: 1,
		borderColor: '#e1e1e1',
		borderRadius: 12,
		padding: 15,
		backgroundColor: '#f8f8f8',
	},
	dateButtonText: {
		marginLeft: 10,
		fontSize: 16,
		color: '#333',
	},
	saveButton: {
		borderRadius: 12,
		overflow: 'hidden',
		marginTop: 10,
	},
	saveButtonGradient: {
		padding: 16,
		alignItems: 'center',
	},
	saveButtonText: {
		color: 'white',
		fontSize: 16,
		fontWeight: 'bold',
	},
});

export default HomeScreen;