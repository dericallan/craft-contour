class Address {
  final String id;
  final String? label;
  final String line1;
  final String? line2;
  final String city;
  final String region;
  final String postalCode;
  final String country;

  Address({
    required this.id,
    required this.label,
    required this.line1,
    required this.line2,
    required this.city,
    required this.region,
    required this.postalCode,
    required this.country,
  });

  factory Address.fromJson(Map<String, dynamic> json) {
    return Address(
      id: json['id'] as String,
      label: json['label'] as String?,
      line1: json['line1'] as String,
      line2: json['line2'] as String?,
      city: json['city'] as String,
      region: json['region'] as String,
      postalCode: json['postal_code'] as String,
      country: json['country'] as String,
    );
  }
}
