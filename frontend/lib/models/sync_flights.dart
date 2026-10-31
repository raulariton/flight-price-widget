class SyncMail {
  final int newFlights;
  final int processed;
  final int failed;

  const SyncMail({
    required this.newFlights,
    required this.processed,
    required this.failed,
  });

  SyncMail.fromJson(Map<String, dynamic> json)
  : newFlights = (json['new'] as num).toInt(),
    processed = (json['processed'] as num).toInt(),
    failed = (json['failed'] as num).toInt();

}