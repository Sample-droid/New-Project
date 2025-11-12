import React, { useState, useEffect } from "react";
import axios from "axios";
import {
  Box, Typography, Button, Stack, Grid, Card, CardContent,
  Divider, CircularProgress, Dialog, DialogTitle, DialogContent,
  DialogActions, TextField, FormControl, InputLabel, Select, MenuItem
} from "@mui/material";
import { motion } from "framer-motion";
import {
  Edit as EditIcon,
  Delete as DeleteIcon,
  ExitToApp as ExitIcon
} from "@mui/icons-material";
import { format } from "date-fns";

const EventHostPart = ({ userId, API_BASE_URL, showSnackbar }) => {
  const [events, setEvents] = useState([]);
  const [joinedEvents, setJoinedEvents] = useState([]);
  const [eventView, setEventView] = useState("hosted");
  const [loading, setLoading] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [openEdit, setOpenEdit] = useState(false);
  const [openDelete, setOpenDelete] = useState(false);
  const [openLeave, setOpenLeave] = useState(false); // ✅ new state for leave confirmation dialog

  const [editData, setEditData] = useState({
    name: "", date: "", location: "", description: "", category: ""
  });

  // -------------------- FETCH HOSTED EVENTS --------------------
  const fetchHostedEvents = () => {
    if (!userId) return;
    setLoading(true);
    axios.get(`${API_BASE_URL}/api/events/user/${userId}`)
      .then(r => setEvents(r.data.events || []))
      .catch(() => showSnackbar("Error fetching hosted events", "error"))
      .finally(() => setLoading(false));
  };

  // -------------------- FETCH JOINED EVENTS --------------------
  const fetchJoinedEvents = async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const r = await axios.get(`${API_BASE_URL}/api/joined/${userId}`);
      setJoinedEvents(r.data.joinedEvents || []);
    } catch {
      showSnackbar("Error fetching joined events", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (eventView === "hosted") fetchHostedEvents();
    else fetchJoinedEvents();
  }, [eventView, userId]);

  // -------------------- EDIT EVENT --------------------
  const handleEditOpen = e => {
    setSelectedEvent(e);
    setEditData({
      name: e.name,
      date: format(new Date(e.date), "yyyy-MM-dd"),
      location: e.location,
      description: e.description,
      category: e.category
    });
    setOpenEdit(true);
  };

  const handleEditChange = e => {
    const { name, value } = e.target;
    setEditData(p => ({ ...p, [name]: value }));
  };

  const handleEditSubmit = async () => {
    try {
      const selDate = new Date(editData.date);
      if (selDate < new Date().setHours(0, 0, 0, 0)) {
        showSnackbar("Event date cannot be in the past.", "error");
        return;
      }
      await axios.put(`${API_BASE_URL}/api/event/${selectedEvent._id}`, editData);
      showSnackbar("Event updated!", "success");
      setOpenEdit(false);
      fetchHostedEvents();
    } catch {
      showSnackbar("Error updating event", "error");
    }
  };

  // -------------------- DELETE EVENT --------------------
  const handleDeleteConfirm = async () => {
    try {
     
      await axios.delete(`${API_BASE_URL}/api/event/${selectedEvent._id}`);
      showSnackbar("Event deleted!", "success");
      setOpenDelete(false);
      fetchHostedEvents();
    } catch {
      showSnackbar("Error deleting event", "error");
    }
  };

  // -------------------- LEAVE EVENT --------------------
  const confirmLeaveEvent = (e) => {
    setSelectedEvent(e);
    setOpenLeave(true);
  };

  const handleLeaveEvent = async () => {
    try {
      const eventId = selectedEvent._id;
      const response = await axios.delete(`${API_BASE_URL}/api/forfeit-event`, {
        data: { userId, eventId },
      });

      if (response.data?.success) {
        showSnackbar("You left the event successfully!", "info");
        setJoinedEvents(prev => prev.filter(j => j.event?._id !== eventId));
      } else {
        showSnackbar(response.data?.message || "Error leaving event", "error");
      }
    } catch (err) {
      const msg = err.response?.data?.message || "Error leaving event";
      showSnackbar(msg, "error");
    } finally {
      setOpenLeave(false);
    }
  };

  const list = eventView === "hosted"
    ? events
    : joinedEvents.map(j => j.event).filter(Boolean);

  return (
    <Box className="fade-in">
      <Typography variant="h5" gutterBottom>Events</Typography>
      <Stack direction="row" spacing={2} sx={{ mb: 3 }}>
        <Button variant={eventView === "hosted" ? "contained" : "outlined"}
                onClick={() => setEventView("hosted")}>Hosted</Button>
        <Button variant={eventView === "participated" ? "contained" : "outlined"}
                onClick={() => setEventView("participated")}>Participated</Button>
      </Stack>

      {loading && <CircularProgress />}
      {!loading && list.length > 0 ? (
        <Grid container spacing={2}>
          {list.map(e => (
            <Grid item xs={12} sm={6} md={4} key={e._id}>
              <motion.div whileHover={{ scale: 1.03 }}>
                <Card className="event-card" sx={{ p: 2 }}>
                  <CardContent>
                    <Typography variant="h6" color="primary">{e.name}</Typography>
                    <Divider sx={{ my: 1 }} />
                    <Typography><strong>Date:</strong> {new Date(e.date).toLocaleDateString()}</Typography>
                    <Typography><strong>Location:</strong> {e.location}</Typography>
                    <Typography><strong>Category:</strong> {e.category}</Typography>
                    <Typography><strong>Description:</strong> {e.description || "None"}</Typography>

                    {eventView === "participated" && (
                      <>
                        <Typography sx={{ mt: 1, fontStyle: "italic", color: "gray" }}>
                          Joined: {joinedEvents.find(j => j.event?._id === e._id)?.joinedAt?.slice(0, 10)}
                        </Typography>
                        <Box sx={{ mt: 2, display: "flex", justifyContent: "flex-end" }}>
                          <Button
                            variant="outlined"
                            color="error"
                            startIcon={<ExitIcon />}
                            onClick={() => confirmLeaveEvent(e)} // ✅ confirmation dialog
                          >
                            Leave Event
                          </Button>
                        </Box>
                      </>
                    )}

                    {eventView === "hosted" && (
                      <Box sx={{ display: "flex", justifyContent: "space-between", mt: 2 }}>
                        <Button variant="outlined" startIcon={<EditIcon />} onClick={() => handleEditOpen(e)}>Edit</Button>
                        <Button color="error" variant="outlined" startIcon={<DeleteIcon />} onClick={() => { setSelectedEvent(e); setOpenDelete(true); }}>Delete</Button>
                      </Box>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            </Grid>
          ))}
        </Grid>
      ) : !loading && (
        <Typography>
          {eventView === "hosted" ? "No hosted events." : "No participated events."}
        </Typography>
      )}

      {/* Edit Dialog */}
      <Dialog open={openEdit} onClose={() => setOpenEdit(false)} fullWidth maxWidth="sm">
        <DialogTitle>Edit Event</DialogTitle>
        <DialogContent>
          <TextField fullWidth label="Name" name="name" value={editData.name} onChange={handleEditChange} margin="normal" />
          <TextField fullWidth type="date" label="Date" name="date"
                     InputLabelProps={{ shrink: true }}
                     inputProps={{ min: new Date().toISOString().split("T")[0] }}
                     value={editData.date} onChange={handleEditChange} margin="normal" />
          <TextField fullWidth label="Location" name="location" value={editData.location} onChange={handleEditChange} margin="normal" />
          <FormControl fullWidth margin="normal">
            <InputLabel>Category</InputLabel>
            <Select name="category" label="Category" value={editData.category} onChange={handleEditChange}>
              <MenuItem value="Food Donation">Food Donation</MenuItem>
              <MenuItem value="Tree Planting">Tree Planting</MenuItem>
              <MenuItem value="Cleaning">Cleaning</MenuItem>
            </Select>
          </FormControl>
          <TextField fullWidth label="Description" name="description" multiline rows={3}
                     value={editData.description} onChange={handleEditChange} margin="normal" />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenEdit(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleEditSubmit}>Save</Button>
        </DialogActions>
      </Dialog>

      {/* Delete Dialog */}
      <Dialog open={openDelete} onClose={() => setOpenDelete(false)}>
        <DialogTitle>Confirm Delete</DialogTitle>
        <DialogContent>
          <Typography>Delete <strong>{selectedEvent?.name}</strong>?</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDelete(false)}>Cancel</Button>
          <Button color="error" variant="contained" onClick={handleDeleteConfirm}>Delete</Button>
        </DialogActions>
      </Dialog>

      {/* ✅ Leave (Forfeit) Confirmation Dialog */}
      <Dialog open={openLeave} onClose={() => setOpenLeave(false)}>
        <DialogTitle>Confirm Leave</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to leave <strong>{selectedEvent?.name}</strong>?
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenLeave(false)}>Cancel</Button>
          <Button color="error" variant="contained" onClick={handleLeaveEvent}>Leave</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default EventHostPart;