import React, { useState, useEffect } from "react";
import { Platform, View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from "react-native";
import MapView, { Marker, Region, PROVIDER_GOOGLE } from "react-native-maps";
import * as Location from "expo-location";

// Only for Web
import { GoogleMap, useLoadScript, Marker as WebMarker } from "@react-google-maps/api";
import axios from "axios";

const GOOGLE_API_KEY = "AIzaSyDbhDt1_GZG_bW-3f5s6cfSTY2CepE4GEg"; // Replace for Web

const containerStyle = { width: "100vw", height: "100vh" };
const DEFAULT_COORDS = { latitude: 37.78825, longitude: -122.4324 };

export default function App() {
  const [region, setRegion] = useState<Region>({
    latitude: DEFAULT_COORDS.latitude,
    longitude: DEFAULT_COORDS.longitude,
    latitudeDelta: 0.01,
    longitudeDelta: 0.01,
  });
  const [marker, setMarker] = useState<{ lat: number; lng: number }>({
    lat: DEFAULT_COORDS.latitude,
    lng: DEFAULT_COORDS.longitude,
  });
  const [address, setAddress] = useState("Fetching address...");
  const [loading, setLoading] = useState(true);

  // Web load
  const { isLoaded } = useLoadScript({ googleMapsApiKey: GOOGLE_API_KEY });

  useEffect(() => {
    const fetchLocation = async () => {
      if (Platform.OS === "web") {
        if (navigator.geolocation) {
          navigator.geolocation.getCurrentPosition(
            (pos) => {
              const lat = pos.coords.latitude;
              const lng = pos.coords.longitude;
              setMarker({ lat, lng });
              setRegion({ ...region, latitude: lat, longitude: lng });
              fetchAddress(lat, lng);
              setLoading(false);
            },
            () => {
              alert("Unable to get your location");
              setLoading(false);
            },
            { enableHighAccuracy: true }
          );
        } else {
          alert("Geolocation not supported");
          setLoading(false);
        }
      } else {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== "granted") {
          alert("Location permission denied");
          setLoading(false);
          return;
        }
        const loc = await Location.getCurrentPositionAsync({});
        const r: Region = {
          latitude: loc.coords.latitude,
          longitude: loc.coords.longitude,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        };
        setRegion(r);
        setMarker({ lat: r.latitude, lng: r.longitude });
        fetchAddress(r.latitude, r.longitude);
        setLoading(false);
      }
    };
    fetchLocation();
  }, []);

  const fetchAddress = async (lat: number, lng: number) => {
    try {
      const res = await axios.get(
        `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${GOOGLE_API_KEY}`
      );
      if (res.data.results.length > 0) setAddress(res.data.results[0].formatted_address);
      else setAddress("No address found");
    } catch (err) {
      console.log(err);
      setAddress("Unable to fetch address");
    }
  };

  const handleWebMapClick = (e: google.maps.MapMouseEvent) => {
    if (e.latLng) {
      const lat = e.latLng.lat();
      const lng = e.latLng.lng();
      setMarker({ lat, lng });
      fetchAddress(lat, lng);
    }
  };

  if (loading || (Platform.OS === "web" && !isLoaded)) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" color="purple" />
        <Text>Loading Map...</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      {Platform.OS === "web" ? (
        <GoogleMap
          mapContainerStyle={containerStyle}
          center={marker}
          zoom={15}
          onClick={handleWebMapClick}
        >
          <WebMarker
            position={marker}
            draggable
            onDragEnd={(e) => {
              const lat = e.latLng?.lat() || 0;
              const lng = e.latLng?.lng() || 0;
              setMarker({ lat, lng });
              fetchAddress(lat, lng);
            }}
          />
        </GoogleMap>
      ) : (
   <MapView
   provider={PROVIDER_GOOGLE}
  style={styles.map}
  initialRegion={region} // Use initialRegion instead of region
  onPress={(e) => {
    const { latitude, longitude } = e.nativeEvent.coordinate;
    setMarker({ lat: latitude, lng: longitude });
    fetchAddress(latitude, longitude);
  }}
>
  {marker && (
    <Marker
      coordinate={{ latitude: marker.lat, longitude: marker.lng }}
      draggable
      onDragEnd={(e) => {
        const { latitude, longitude } = e.nativeEvent.coordinate;
        setMarker({ lat: latitude, lng: longitude });
        fetchAddress(latitude, longitude);
      }}
    />
  )}
</MapView>

      )}

      <View style={styles.bottomCard}>
        <Text style={styles.addressText}>{address}</Text>
        <TouchableOpacity style={styles.confirmBtn}>
          <Text style={styles.confirmText}>Confirm Location</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  map: { flex: 1 },
  bottomCard: {
    position: "absolute",
    bottom: 0,
    width: "100%",
    backgroundColor: "#fff",
    padding: 15,
    borderTopLeftRadius: 15,
    borderTopRightRadius: 15,
    elevation: 5,
    alignItems: "center",
  },
  addressText: { fontSize: 16, marginBottom: 10, textAlign: "center" },
  confirmBtn: {
    backgroundColor: "purple",
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: "center",
  },
  confirmText: { color: "#fff", fontWeight: "bold", fontSize: 16 },
});
