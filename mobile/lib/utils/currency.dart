import 'package:intl/intl.dart';

final _currencyFormatter = NumberFormat.currency(locale: 'en_IN', symbol: '₹', decimalDigits: 2);

String formatCurrency(num amount) => _currencyFormatter.format(amount);
