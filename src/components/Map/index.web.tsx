import { forwardRef } from "react";
import { StyleSheet } from "react-native";
import MapView, { MapViewProps } from "react-native-maps";

import { googleWebMapsApiKey } from "../../const";

const Map = forwardRef((props: MapViewProps, ref) => {
  return (
    <MapView
      style={styles.map}
      provider="google"
      googleMapsApiKey={googleWebMapsApiKey}
      loadingEnabled
      ref={ref}
      {...props}
    />
  );
});

export default Map;

const styles = StyleSheet.create({
  map: {
    flex: 1,
  },
});
