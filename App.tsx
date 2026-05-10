import AsyncStorage from "@react-native-async-storage/async-storage";
import DateTimePicker, {
  DateTimePickerEvent
} from "@react-native-community/datetimepicker";
import * as Notifications from "expo-notifications";
import { StatusBar } from "expo-status-bar";
import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Platform,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View
} from "react-native";

const MESSAGE = "人生うまくいく";
const STORAGE_KEY = "notification_time";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true
  })
});

type SavedTime = {
  hour: number;
  minute: number;
};

function toDisplayTime(time: SavedTime) {
  return `${String(time.hour).padStart(2, "0")}:${String(time.minute).padStart(2, "0")}`;
}

function dateFromTime(time: SavedTime) {
  const date = new Date();
  date.setHours(time.hour);
  date.setMinutes(time.minute);
  date.setSeconds(0);
  date.setMilliseconds(0);
  return date;
}

async function scheduleDailyNotification(time: SavedTime) {
  await Notifications.cancelAllScheduledNotificationsAsync();

  await Notifications.scheduleNotificationAsync({
    content: {
      title: MESSAGE,
      body: MESSAGE
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: time.hour,
      minute: time.minute
    }
  });
}

export default function App() {
  const [time, setTime] = useState<SavedTime>({ hour: 8, minute: 0 });
  const [isSettingOpen, setIsSettingOpen] = useState(false);
  const [showPicker, setShowPicker] = useState(false);
  const pickerDate = useMemo(() => dateFromTime(time), [time]);

  useEffect(() => {
    async function loadSavedTime() {
      const saved = await AsyncStorage.getItem(STORAGE_KEY);
      if (!saved) return;

      const parsed = JSON.parse(saved) as SavedTime;
      setTime(parsed);
    }

    loadSavedTime().catch(() => {
      Alert.alert("設定の読み込みに失敗しました");
    });
  }, []);

  async function saveTime(nextTime: SavedTime) {
    const { status } = await Notifications.requestPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("通知が許可されていません", "iPhoneの設定から通知を許可してください。");
      return;
    }

    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(nextTime));
    await scheduleDailyNotification(nextTime);
    setTime(nextTime);
  }

  async function handleChange(event: DateTimePickerEvent, selectedDate?: Date) {
    if (Platform.OS !== "ios") {
      setShowPicker(false);
    }

    if (event.type === "dismissed" || !selectedDate) return;

    const nextTime = {
      hour: selectedDate.getHours(),
      minute: selectedDate.getMinutes()
    };

    try {
      await saveTime(nextTime);
    } catch {
      Alert.alert("時刻の保存に失敗しました");
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      {isSettingOpen ? (
        <View style={styles.container}>
          <View style={styles.setting}>
            <Text style={styles.label}>通知時刻</Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => setShowPicker(true)}
              style={({ pressed }) => [
                styles.timeButton,
                pressed && styles.timeButtonPressed
              ]}
            >
              <Text style={styles.timeText}>{toDisplayTime(time)}</Text>
            </Pressable>
          </View>

          {showPicker && (
            <DateTimePicker
              display={Platform.OS === "ios" ? "spinner" : "default"}
              mode="time"
              onChange={handleChange}
              value={pickerDate}
            />
          )}

          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setShowPicker(false);
              setIsSettingOpen(false);
            }}
            style={({ pressed }) => [
              styles.secondaryButton,
              pressed && styles.timeButtonPressed
            ]}
          >
            <Text style={styles.secondaryButtonText}>戻る</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.container}>
          <Text style={styles.message}>{MESSAGE}</Text>
          <Text style={styles.currentTime}>通知時刻 {toDisplayTime(time)}</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => setIsSettingOpen(true)}
            style={({ pressed }) => [
              styles.timeButton,
              pressed && styles.timeButtonPressed
            ]}
          >
            <Text style={styles.buttonText}>時刻設定</Text>
          </Pressable>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#ffffff"
  },
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24
  },
  message: {
    color: "#111111",
    fontSize: 40,
    fontWeight: "700",
    lineHeight: 56,
    marginBottom: 32,
    textAlign: "center"
  },
  currentTime: {
    color: "#444444",
    fontSize: 16,
    marginBottom: 40
  },
  setting: {
    alignItems: "center",
    gap: 12
  },
  label: {
    color: "#444444",
    fontSize: 16
  },
  timeButton: {
    alignItems: "center",
    borderColor: "#111111",
    borderRadius: 8,
    borderWidth: 1,
    minWidth: 144,
    paddingHorizontal: 24,
    paddingVertical: 14
  },
  timeButtonPressed: {
    opacity: 0.55
  },
  timeText: {
    color: "#111111",
    fontSize: 24,
    fontWeight: "600"
  },
  buttonText: {
    color: "#111111",
    fontSize: 18,
    fontWeight: "600"
  },
  secondaryButton: {
    marginTop: 40,
    paddingHorizontal: 24,
    paddingVertical: 14
  },
  secondaryButtonText: {
    color: "#111111",
    fontSize: 17
  }
});
