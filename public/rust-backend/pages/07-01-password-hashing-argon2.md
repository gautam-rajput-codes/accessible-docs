# Password Hashing with Argon2

> **In this page:** Learn how to securely hash and verify user passwords in Rust using the pure-Rust `argon2` crate (part of RustCrypto), adhering to modern cryptographic standards and avoiding weak algorithms like MD5, SHA-256, or bcrypt.

## Why Argon2?

Argon2 won the Password Hashing Competition in 2015 and is widely recognized as the gold standard for secure password hashing. Unlike fast cryptographic hashes (such as SHA-256) or older algorithms (such as bcrypt), Argon2 is memory-hard, making GPU-based brute-force and side-channel attacks economically unfeasible.

In Rust backend development, we use the `argon2` crate from the RustCrypto organization for secure, pure-Rust password hashing. It provides safe defaults, prevents timing attacks through constant-time verification, and serializes output into the standard PHC string format.

## Adding Dependencies

Add the `argon2` crate and `rand_core` to your `Cargo.toml`:

```toml
[dependencies]
argon2 = "0.5"
rand_core = { version = "0.6", features = ["std"] }
```

## Hashing Passwords

When a user registers or updates their password, generate a secure random salt and hash the plaintext password using Argon2id (the recommended hybrid variant combining Argon2i and Argon2d):

```rust
use argon2::{
    password_hash::{rand_core::OsRng, PasswordHasher, SaltString},
    Argon2,
};

/// Hash a plaintext password securely using Argon2id.
pub fn hash_password(password: &str) -> Result<String, argon2::password_hash::Error> {
    // Generate a secure random salt using operating system RNG
    let salt = SaltString::generate(&mut OsRng);
    
    // Configure Argon2 (default parameters use Argon2id with secure memory/time costs)
    let argon2 = Argon2::default();
    
    // Hash password and encode as PHC string format
    let password_hash = argon2.hash_password(password.as_bytes(), &salt)?;
    
    Ok(password_hash.to_string())
}
```

## Verifying Passwords

During login, retrieve the stored PHC string hash from your database and verify the incoming plaintext password:

```rust
use argon2::{
    password_hash::PasswordVerifier,
    Argon2, PasswordHash,
};

/// Verify a plaintext password against a stored Argon2 PHC hash string.
pub fn verify_password(password: &str, password_hash_str: &str) -> Result<bool, argon2::password_hash::Error> {
    // Parse the stored hash string back into a PasswordHash struct
    let parsed_hash = PasswordHash::new(password_hash_str)?;
    
    // Verify using constant-time comparison
    let is_valid = Argon2::default()
        .verify_password(password.as_bytes(), &parsed_hash)
        .is_ok();
        
    Ok(is_valid)
}
```

## Customizing Argon2 Parameters

For advanced workloads, you can customize the memory cost, time cost, and parallelism in `Params`:

```rust
use argon2::{Algorithm, Argon2, Params, Version, password_hash::{PasswordHasher, SaltString, rand_core::OsRng}};

pub fn custom_hash(password: &str) -> Result<String, argon2::password_hash::Error> {
    let salt = SaltString::generate(&mut OsRng);
    
    // Custom parameters: 64MB memory, 3 iterations, 4 parallelism lanes
    let params = Params::new(64 * 1024, 3, 4, None)?;
    let argon2 = Argon2::new(Algorithm::Argon2id, Version::V0x13, params);
    
    let password_hash = argon2.hash_password(password.as_bytes(), &salt)?;
    Ok(password_hash.to_string())
}
```

## Common Pitfalls

1. **Using Fast Hashes (SHA-256 / MD5):** Never hash passwords with standard cryptographic hashes. Attackers can compute billions of SHA-256 hashes per second on consumer hardware.
2. **Hardcoding or Reusing Salts:** Each password must have a unique, cryptographically secure random salt stored alongside the hash to prevent rainbow table attacks.
3. **Blocking Async Runtimes:** Password hashing is intentionally CPU- and memory-intensive. In async web frameworks like Axum, run hashing in `tokio::task::spawn_blocking` to avoid starving the async event loop.
4. **Timing Attacks on Verification:** Always use constant-time comparison routines provided by crypto libraries to prevent attackers from measuring response times to guess passwords.

## Open-Source References

- [RustCrypto Argon2 Repository](https://github.com/RustCrypto/passengers/tree/master/argon2)
- [Argon2 Crate on crates.io](https://crates.io/crates/argon2)
- [Password Hashing Competition (PHC) Specification](https://github.com/P-H-C/phc-winner-argon2)
