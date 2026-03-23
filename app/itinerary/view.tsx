import { useState, useCallback } from 'react';
import { StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTripStore, selectCanUndo } from '@/store';
import {
  ItineraryHeader,
  DraggableDayCard,
  MoveToDayModal,
  AddActivityModal,
  PackingListSheet,
  EmptyItinerary,
  ExportSheet,
  OfflineBanner,
} from '@/components';
import { reorderActivitiesInDay, moveActivityToDay, deleteActivity } from '@/utils';
import { Activity } from '@/types';
import { COLORS, SPACING } from '@/constants';

type ActiveView = 'cards' | 'map' | 'calendar';

export default function ItineraryView() {
  const router = useRouter();
  const { currentTrip, updateItinerary, undoItinerary, updateTripStatus, isOnline } = useTripStore();
  const canUndo = useTripStore(selectCanUndo);
  const [activeView, setActiveView] = useState<ActiveView>('cards');
  const [exportVisible, setExportVisible] = useState(false);
  const [packingVisible, setPackingVisible] = useState(false);

  // Move-to-day modal state
  const [moveModal, setMoveModal] = useState<{
    visible: boolean;
    activityId: string;
    fromDayIndex: number;
  }>({ visible: false, activityId: '', fromDayIndex: 0 });

  // Add-activity modal state
  const [addModal, setAddModal] = useState<{ visible: boolean; dayIndex: number }>({
    visible: false,
    dayIndex: 0,
  });

  const handleReorder = useCallback(
    (dayIndex: number, from: number, to: number) => {
      if (!currentTrip || !isOnline) return;
      const updated = reorderActivitiesInDay(
        currentTrip.itinerary.itinerary,
        dayIndex,
        from,
        to,
      );
      updateItinerary({ itinerary: updated });
    },
    [currentTrip, updateItinerary],
  );

  const handleRequestMove = useCallback((activityId: string, fromDayIndex: number) => {
    setMoveModal({ visible: true, activityId, fromDayIndex });
  }, []);

  const handleConfirmMove = useCallback(
    (toDayIndex: number) => {
      if (!currentTrip || !isOnline) return;
      const updated = moveActivityToDay(
        currentTrip.itinerary.itinerary,
        moveModal.fromDayIndex,
        toDayIndex,
        moveModal.activityId,
      );
      updateItinerary({ itinerary: updated });
      setMoveModal(s => ({ ...s, visible: false }));
    },
    [currentTrip, moveModal, updateItinerary],
  );

  const handleDelete = useCallback(
    (activityId: string, dayIndex: number) => {
      if (!currentTrip) return;
      const updated = deleteActivity(currentTrip.itinerary.itinerary, dayIndex, activityId);
      updateItinerary({ itinerary: updated });
    },
    [currentTrip, updateItinerary],
  );

  const handleAdd = useCallback((dayIndex: number) => {
    setAddModal({ visible: true, dayIndex });
  }, []);

  const handleConfirmAdd = useCallback(
    (activity: Activity) => {
      if (!currentTrip) return;
      const days = currentTrip.itinerary.itinerary;
      const updated = days.map((d, i) =>
        i === addModal.dayIndex ? { ...d, activities: [...d.activities, activity] } : d,
      );
      updateItinerary({ itinerary: updated });
    },
    [currentTrip, addModal.dayIndex, updateItinerary],
  );

  const handleShare = useCallback(() => {
    setExportVisible(true);
  }, []);

  const handleViewChange = useCallback(
    (view: ActiveView) => {
      setActiveView(view);
      if (view === 'map') router.push('/itinerary/map');
      if (view === 'calendar') router.push('/itinerary/calendar');
    },
    [router],
  );

  if (!currentTrip) return <EmptyItinerary />;

  const days = currentTrip.itinerary.itinerary;

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      {!isOnline && <OfflineBanner />}
      <ItineraryHeader
        trip={currentTrip}
        activeView={activeView}
        onViewChange={handleViewChange}
        onChat={isOnline ? () => router.push('/itinerary/chat') : undefined}
        onShare={isOnline ? handleShare : undefined}
        canUndo={canUndo && isOnline}
        onUndo={undoItinerary}
        onPacking={() => setPackingVisible(true)}
      />

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {days.map((day, i) => (
          <DraggableDayCard
            key={day.day}
            day={day}
            dayIndex={i}
            totalDays={days.length}
            onReorder={handleReorder}
            onMoveToDay={handleRequestMove}
            onDelete={handleDelete}
            onAdd={handleAdd}
          />
        ))}
      </ScrollView>

      <MoveToDayModal
        visible={moveModal.visible}
        days={days}
        fromDayIndex={moveModal.fromDayIndex}
        onSelect={handleConfirmMove}
        onClose={() => setMoveModal(s => ({ ...s, visible: false }))}
      />

      <AddActivityModal
        visible={addModal.visible}
        dayLabel={days[addModal.dayIndex] ? `Day ${days[addModal.dayIndex].day}` : ''}
        onAdd={handleConfirmAdd}
        onClose={() => setAddModal(s => ({ ...s, visible: false }))}
      />

      {currentTrip && (
        <ExportSheet
          visible={exportVisible}
          trip={currentTrip}
          onClose={() => setExportVisible(false)}
        />
      )}

      {currentTrip && (
        <PackingListSheet
          visible={packingVisible}
          trip={currentTrip}
          onClose={() => setPackingVisible(false)}
          onMarkConfirmed={() => updateTripStatus(currentTrip.id, 'confirmed')}
          onMarkDone={() => {
            updateTripStatus(currentTrip.id, 'done');
            setPackingVisible(false);
          }}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  scroll: { padding: SPACING.lg, paddingBottom: SPACING.xxl },
});
