import { z } from 'zod';

export const EmailFlightsRequestDTO = z.object({
  plusAddressingAliasId: z.string().min(1),
});

export type EmailFlightsRequestDTO = z.infer<typeof EmailFlightsRequestDTO>;

const FlightResponse = z.object({
  originCityIataCode: z.string().min(2).max(3),
  destinationCityIataCode: z.string().min(2).max(3),
  departureTime: z.iso.time(),
  arrivalTime: z.iso.time(),
  departureDate: z.iso.date(),
  returnDate: z.iso.date().optional(),
  currencyCode: z.currencyCode(),
  price: z.number().positive(),
  flightOperator: z.string().min(1),
  flightOperatorLogoImageUrl: z.url(),
  priceLastUpdatedDateTime: z.iso.datetime(),
});

const EmailFlightsResponse = z.object({
  flights: z.array(FlightResponse),
});

export type FlightResponse = z.infer<typeof FlightResponse>;
export type EmailFlightsResponseDTO = z.infer<typeof EmailFlightsResponse>;
