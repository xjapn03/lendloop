output "public_ip" {
  description = "Static public IPv4 of the Lightsail instance."
  value       = aws_lightsail_static_ip.app.ip_address
}

output "app_url" {
  description = "Application URL once DNS and TLS are configured."
  value       = "https://${var.app_domain}"
}

output "n8n_url" {
  description = "n8n URL once DNS and TLS are configured."
  value       = "https://${var.n8n_domain}"
}

output "ssh_command" {
  description = "SSH command for the ubuntu user."
  value       = "ssh ubuntu@${aws_lightsail_static_ip.app.ip_address}"
}
