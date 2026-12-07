variable "region" {
  description = "AWS region for the Lightsail instance."
  type        = string
  default     = "us-east-2"
}

variable "project_name" {
  description = "Short project name used in resource names."
  type        = string
  default     = "lendloop"
}

variable "environment" {
  description = "Deployment environment tag."
  type        = string
  default     = "demo"
}

variable "instance_bundle_id" {
  description = "Lightsail bundle. small_2_0 is the 2 GB / $12-class instance recommended for Next.js + n8n."
  type        = string
  default     = "small_2_0"
}

variable "blueprint_id" {
  description = "Lightsail OS blueprint."
  type        = string
  default     = "ubuntu_24_04"
}

variable "ssh_cidr" {
  description = "CIDR allowed to SSH. Restrict this to your home/office IP; do not leave 0.0.0.0/0 in production."
  type        = string
  default     = "0.0.0.0/0"
}

variable "ssh_public_key" {
  description = "SSH public key for the ubuntu user. Leave empty to attach an existing key pair manually."
  type        = string
  default     = ""
  sensitive   = false
}

variable "app_domain" {
  description = "Public hostname for the Next.js app, e.g. lendloop.example.com."
  type        = string
  default     = "lendloop.example.com"
}

variable "n8n_domain" {
  description = "Public hostname for n8n, e.g. n8n.example.com."
  type        = string
  default     = "n8n.example.com"
}

variable "hosted_zone_id" {
  description = "Optional Route 53 hosted zone id. Leave empty to create DNS records manually."
  type        = string
  default     = ""
}
