import React, { useState, useEffect } from "react";
import axios from "axios";
import { jwtDecode } from "jwt-decode";
import {
  AppBar, Toolbar, Typography, IconButton, Menu, MenuItem,
  Box, Card, CardContent, CircularProgress, Button, Avatar, Stack,
  Snackbar, Alert
} from "@mui/material";
import {
  Logout as LogoutIcon, AccountCircle as AccountCircleIcon,
  Event as EventIcon, Home as HomeIcon, Info as InfoIcon,
  ContactMail as ContactMailIcon
} from "@mui/icons-material";
import "./logindashboard.css";import EventHostPart from "./EventHostPart";


const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

const LoginDashboard = () => {
  const [activeSection, setActiveSection] = useState("userInfo");
  const [userData, setUserData] = useState(null);
  const [userId, setUserId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [anchorEl, setAnchorEl] = useState(null);
  const [snackbar, setSnackbar] = useState({
    open: false, message: "", severity: "success"
  });

  const showSnackbar = (msg, sev = "success") => {
    setSnackbar({ open: true, message: msg, severity: sev });
    setTimeout(() => setSnackbar(prev => ({ ...prev, open: false })), 2500);
  };

  useEffect(() => {
    try {
      const token = localStorage.getItem("token");
      if (token) setUserId(jwtDecode(token).id);
    } catch (e) {
      console.error("Invalid token", e);
    }
  }, []);

  useEffect(() => {
    if (activeSection === "userInfo" && userId) {
      setLoading(true);
      axios.get(`${API_BASE_URL}/api/user/${userId}`)
        .then(r => setUserData(r.data))
        .catch(() => showSnackbar("Error fetching user data", "error"))
        .finally(() => setLoading(false));
    }
  }, [activeSection, userId]);

  const handleUserMenuOpen = e => setAnchorEl(e.currentTarget);
  const handleUserMenuClose = () => setAnchorEl(null);
  const handleLogout = () => {
    localStorage.removeItem("token");
    window.location.href = "/login";
  };
  const navigateTo = path => () => { window.location.href = path; };

  const renderUserInfo = () => (
    <Box className="fade-in">
      <Typography variant="h5" gutterBottom>User Information</Typography>
      {loading && <CircularProgress />}
      {userData && !loading && (
        <Card className="info-card">
          <CardContent>
            <Typography><strong>Name:</strong> {userData.username}</Typography>
            <Typography><strong>Email:</strong> {userData.email}</Typography>
            <Typography><strong>Role:</strong> {userData.role}</Typography>
            <Typography><strong>Joined:</strong> {userData.createdAt?.slice(0,10) || "N/A"}</Typography>
          </CardContent>
        </Card>
      )}
    </Box>
  );

  return (
    <Box className="dashboard-container">
      {/* Navbar */}
      <AppBar position="static" sx={{ background: "#2C2F48" }}>
        <Toolbar sx={{ justifyContent: "space-between" }}>
          <Typography variant="h6" sx={{ fontWeight: 600 }}>Eventify</Typography>
          <Stack direction="row" spacing={2} alignItems="center">
            <Button color="inherit" startIcon={<HomeIcon />} onClick={navigateTo("/home")}>Home</Button>
            <Button color="inherit" startIcon={<InfoIcon />} onClick={navigateTo("/features")}>Features</Button>
            <Button color="inherit" startIcon={<ContactMailIcon />} onClick={navigateTo("/contact")}>Contact</Button>

            <IconButton color="inherit" onClick={handleUserMenuOpen}>
              <Avatar sx={{ width: 32, height: 32, bgcolor: "secondary.main" }}>
                <AccountCircleIcon />
              </Avatar>
            </IconButton>

            <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={handleUserMenuClose}
                  PaperProps={{ sx: { mt: 1 } }}>
              <MenuItem onClick={() => { setActiveSection("userInfo"); handleUserMenuClose(); }}>
                <AccountCircleIcon fontSize="small" sx={{ mr: 1 }} /> User Info
              </MenuItem>
              <MenuItem onClick={() => { setActiveSection("events"); handleUserMenuClose(); }}>
                <EventIcon fontSize="small" sx={{ mr: 1 }} /> Events
              </MenuItem>
              <MenuItem onClick={handleLogout} sx={{ color: "error.main" }}>
                <LogoutIcon fontSize="small" sx={{ mr: 1 }} /> Logout
              </MenuItem>
            </Menu>
          </Stack>
        </Toolbar>
      </AppBar>

      {/* Main Content */}
      <Box className="dashboard-content" sx={{ p: 3 }}>
        {activeSection === "userInfo" && renderUserInfo()}
        {activeSection === "events" && (
          <EventHostPart
            userId={userId}
            API_BASE_URL={API_BASE_URL}
            showSnackbar={showSnackbar}
          />
        )}
      </Box>

      <Snackbar open={snackbar.open} anchorOrigin={{ vertical: "bottom", horizontal: "center" }}>
        <Alert severity={snackbar.severity} sx={{ width: "100%" }}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};
export default LoginDashboard;