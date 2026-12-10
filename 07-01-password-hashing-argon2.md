# Password Hashing with Argon2

> **In this page:** Learn how to securely hash and verify user passwords in Rust using the `argon2` crate, following industry best practices for secure backend authentication.

---

Storing user passwords in plain text is a severe security vulnerability. If a database is compromised, plain-text passwords expose every user immediately. Hashing passwords with a specialized key derivation function like **Argon2** (specifically **Argon2id**, the winner of the Password Hashing Competition) ensures that even if your database leaks, attackers cannot easily reverse the passwords or brute-force them at scale.

In this guide, we will implement secure password hashing and verification using the pure-Rust `argon2` crate.

---

## Why Argon2id?

Argon2 comes in three variants:
1. **Argon2d**: Data-dependent memory access. Fast, but vulnerable to side-channel timing attacks.
2. **Argon2i**: Data-independent memory access. Resistant to side-channel attacks, but weaker against GPU/ASIC cracking.
3. **Argon2id**: A hybrid of Argon2d and Argon2i. It uses data-dependent memory access for the first passes (resisting GPU cracking) and data-independent for the later passes (resisting side-channel attacks). **Argon2id is the recommended standard for password hashing.**

---

## Adding Dependencies

Add the `argon2` crate to your `Cargo.toml`:

```toml
[dependencies]
argon2 = "0.5"
rand_core = { version = "0.6", features = ["std"] }
```

---

## Hashing and Verifying Passwords

The `argon2` crate provides a high-level API that handles salt generation, parameter encoding, and PHC string formatting automatically.

```rust
use argon2::{
    password_hash::{
        rand_core::OsRng,
        PasswordHash, PasswordHasher, PasswordVerifier, SaltString
    },
    Argon2,
};

/// Hashes a plain-text password using Argon2id.
pub fn hash_password(password: &str) -> Result<String, argon2::password_hash::Error> {
    // Generate a secure cryptographically random salt
    let salt = SaltString::generate(&mut OsRng);

    // Configure Argon2id with default parameters (recommended)
    let argon2 = Argon2::default();

    // Hash the password and encode it into a PHC string format
    let password_hash = argon2.hash_password(password.as_bytes(), &salt)?;

    Ok(password_hash.to_string())
}

/// Verifies a plain-text password against a stored Argon2 PHC hash string.
pub fn verify_password(password: &str, stored_hash: &str) -> bool {
    let parsed_hash = match PasswordHash::new(stored_hash) {
        Ok(hash) => hash,
        Err(_) => return false,
    };

    Argon2::default()
        .verify_password(password.as_bytes(), &parsed_hash)
        .is_ok()
}

fn main() -> Result<(), Box<dyn std::error::Error>> {
    let password = "SuperSecurePassword123!";
    
    // Hash the password upon user registration
    let hashed = hash_password(password)?;
    println!("Stored Hash: {}", hashed);

    // Verify correct password during login
    assert!(verify_password(password, &hashed));
    println!("Password verified successfully!");

    // Verify incorrect password
    assert!(!verify_password("WrongPassword", &hashed));
    println!("Incorrect password correctly rejected!");

    Ok(())
}
```

---

## Common Pitfalls

- **Reusing Salts**: Never use a static salt or no salt. Every password must have a unique, randomly generated salt to prevent rainbow table attacks.
- **Wrong Variant**: Avoid using older algorithms like MD5, SHA-256, or bcrypt where Argon2id is available. Standard cryptographic hash functions are too fast, making them trivial to brute-force with modern GPUs.
- **Blocking the Tokio Runtime**: Hashing CPU-intensive memory-hard functions like Argon2 blocks the current thread. In an asynchronous Axum backend, always offload hashing and verification using `tokio::task::spawn_blocking`:

```rust
pub async fn hash_password_async(password: String) -> Result<String, argon2::password_hash::Error> {
    tokio::task::spawn_blocking(move || {
        let salt = SaltString::generate(&mut OsRng);
        Argon2::default()
            .hash_password(password.as_bytes(), &salt)
            .map(|h| h.to_string())
    })
    .await
    .map_err(|_| argon2::password_hash::Error::Server)?
}
```

---

## Open-Source References

- [Rust Argon2 Crate (GitHub)](https://github.com/RustCrypto/password-hashes)
- [Password Hashing Competition (Argon2)](https://www.password-hashing.net/)
- [OWASP Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)
