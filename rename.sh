sed -i 's/deleteAppointment,/archiveAppointment,/g' src/pages/AdminDashboard.tsx
sed -i 's/deleteCompletedAppointments,/archiveCompletedAppointments,/g' src/pages/AdminDashboard.tsx
sed -i 's/deleteAppointment(/archiveAppointment(/g' src/pages/AdminDashboard.tsx
sed -i 's/deleteCompletedAppointments(/archiveCompletedAppointments(/g' src/pages/AdminDashboard.tsx

sed -i 's/appointmentToDelete/appointmentToArchive/g' src/pages/AdminDashboard.tsx
sed -i 's/setAppointmentToDelete/setAppointmentToArchive/g' src/pages/AdminDashboard.tsx

sed -i 's/showBatchDeleteModal/showBatchArchiveModal/g' src/pages/AdminDashboard.tsx
sed -i 's/setShowBatchDeleteModal/setShowBatchArchiveModal/g' src/pages/AdminDashboard.tsx

sed -i 's/handleDeleteCompletedAppointment/handleArchiveCompletedAppointment/g' src/pages/AdminDashboard.tsx
sed -i 's/handleBatchDeleteCompleted/handleBatchArchiveCompleted/g' src/pages/AdminDashboard.tsx

sed -i 's/isDeleting/isArchiving/g' src/pages/AdminDashboard.tsx
sed -i 's/setIsDeleting/setIsArchiving/g' src/pages/AdminDashboard.tsx

sed -i 's/isBatchDeleting/isBatchArchiving/g' src/pages/AdminDashboard.tsx
sed -i 's/setIsBatchDeleting/setIsBatchArchiving/g' src/pages/AdminDashboard.tsx

sed -i 's/Delete Completed Record/Archive Completed Record/g' src/pages/AdminDashboard.tsx
sed -i 's/Delete Record/Archive Record/g' src/pages/AdminDashboard.tsx
sed -i "s/> Delete</> Archive</g" src/pages/AdminDashboard.tsx
sed -i "s/>Delete</>Archive</g" src/pages/AdminDashboard.tsx
sed -i "s/> Deleting...</> Archiving...</g" src/pages/AdminDashboard.tsx
sed -i 's/title="Delete/title="Archive/g' src/pages/AdminDashboard.tsx
sed -i "s/deleted from the system/archived/g" src/pages/AdminDashboard.tsx
sed -i "s/delete appointment/archive appointment/g" src/pages/AdminDashboard.tsx
sed -i "s/delete completed appointments/archive completed appointments/g" src/pages/AdminDashboard.tsx
sed -i "s/permanently delete this completed appointment/archive this completed appointment/g" src/pages/AdminDashboard.tsx
sed -i "s/remove the record from the dashboard roster and cannot be undone/move the record to the archives/g" src/pages/AdminDashboard.tsx
