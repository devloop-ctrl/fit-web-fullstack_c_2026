import mongoose from 'mongoose';

// A place on Earth, read from a device (GPS or network location).
// Used inside other models (the shop and delivery bills): it has no _id and no collection.
// _________
// LOCATION SUB-SCHEMA (Embedded coordinates, no collection)
// _________
const LocationSchema = new mongoose.Schema({
  // Required field: set required: true
  lat: {
    type: Number,
    required: [true, 'Latitude is required'],
    min: [-90, 'Latitude must be between -90 and 90'],
    max: [90, 'Latitude must be between -90 and 90']
  },
  lng: {
    type: Number,
    required: [true, 'Longitude is required'],
    min: [-180, 'Longitude must be between -180 and 180'],
    max: [180, 'Longitude must be between -180 and 180']
  }
}, { _id: false });

export default LocationSchema;
