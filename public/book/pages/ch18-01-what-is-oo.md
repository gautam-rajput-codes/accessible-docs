# Characteristics of Object-Oriented Languages

> **In this page:**
> - Whether Rust is considered an object-oriented programming (OOP) language.
> - How Rust supports objects and encapsulation using structs, enums, and the `pub` keyword.
> - How Rust replaces traditional class inheritance with traits and polymorphism.

There is no single agreement in the programming community on what features a language must have to be considered "object-oriented" (OOP). Rust is influenced by many programming paradigms, including OOP. For example, we explored functional programming features in Chapter 13. 

Usually, object-oriented languages share three common characteristics:
1. **Objects**
2. **Encapsulation**
3. **Inheritance**

Let’s look at what each characteristic means and whether Rust supports it.

## Objects Contain Data and Behavior

The famous book *Design Patterns: Elements of Reusable Object-Oriented Software* (often called the _Gang of Four_ book) defines object-oriented programming like this:

> Object-oriented programs are made up of objects. An **object** packages both data and the procedures that operate on that data. The procedures are typically called **methods** or **operations**.

By this definition, **Rust is object-oriented**. 
- Structs and enums hold data.
- `impl` blocks provide methods for structs and enums. 

Even though Rust does not call structs and enums "objects," they provide the exact same functionality according to the Gang of Four definition.

## Encapsulation That Hides Implementation Details

**Encapsulation** means that an object's internal details are hidden from the code that uses it. 

- The only way to interact with an object is through its public API.
- Code outside the object cannot reach into its internals to change data or behavior directly.
- This lets programmers change or refactor the object's internals later without breaking the code that uses it.

### Controlling Visibility in Rust

We learned how to control visibility in Chapter 7. 
- Use the `pub` keyword to make modules, types, functions, and methods public.
- By default, everything else is **private**.

For example, we can define a struct named `AveragedCollection`. It stores a list of numbers (`i32`) and a cached average (`f64`). Because it caches the average, it does not need to recalculate the average every time someone asks for it.

**Listing 18-1 (src/lib.rs):** *An `AveragedCollection` struct that maintains a list of integers and the average of the items in the collection*
```rust
pub struct AveragedCollection {
    list: Vec<i32>,
    average: f64,
}
```
*Note: This example does not compile yet.*

The struct itself is `pub` so other code can use it, but its fields (`list` and `average`) remain private. Keeping the fields private ensures that whenever numbers are added or removed, the average stays updated correctly. 

We provide public methods (`add`, `remove`, and `average`) to interact with the collection safely, as shown in Listing 18-2.

**Listing 18-2 (src/lib.rs):** *Implementations of the public methods `add`, `remove`, and `average` on `AveragedCollection`*
```rust
impl AveragedCollection {
    pub fn add(&mut self, value: i32) {
        self.list.push(value);
        self.update_average();
    }

    pub fn remove(&mut self) -> Option<i32> {
        let result = self.list.pop();
        match result {
            Some(value) => {
                self.update_average();
                Some(value)
            }
            None => None,
        }
    }

    pub fn average(&self) -> f64 {
        self.average
    }

    fn update_average(&mut self) {
        let total: i32 = self.list.iter().sum();
        self.average = total as f64 / self.list.len() as f64;
    }
}
```
*Note: This example does not compile yet.*

### Why Encapsulation Matters Here

- The public methods `add`, `remove`, and `average` are the **only** ways to modify or read data in `AveragedCollection`.
- Every time an item is added or removed, the code calls the private helper method `update_average` to keep the cached average correct.
- External code cannot modify `list` directly. If external code could modify `list` directly, the `average` field could easily fall out of sync.

Because we encapsulated `AveragedCollection`, we can change its internal data structures later. For instance, we could change `list` from a `Vec<i32>` to a `HashSet<i32>`. As long as the public method signatures (`add`, `remove`, `average`) stay the same, any code using `AveragedCollection` will continue to work without changes.

If encapsulation is required for an OOP language, **Rust fully meets that requirement**.

## Inheritance as a Type System and Code Sharing

**Inheritance** is a mechanism where an object inherits fields and methods from another object's definition, avoiding duplicated code.

If a language must support class inheritance to be considered object-oriented, **Rust is not an object-oriented language**. Rust has no built-in way to define a struct that inherits another struct's fields and methods automatically (without using macros).

However, if you are used to inheritance, Rust provides alternative features that solve the same problems.

### Why Do Programmers Use Inheritance?

Programmers usually choose inheritance for two main reasons:

1. **Code Reuse:** Implementing behavior once so multiple types can share it.
   - In Rust, you can achieve this using **default trait method implementations**. 
   - For example, in Chapter 10 (Listing 10-14), we added a default implementation for the `summarize` method on the `Summary` trait. Any type implementing `Summary` automatically got the `summarize` method without extra code.
   - You can also **override** default trait methods when implementing a trait, just like a child class overrides a parent method.

2. **Polymorphism (Type System):** Allowing a child type to be used anywhere a parent type is expected. Polymorphism means you can substitute different objects for each other at runtime if they share common behaviors.

> ### Polymorphism
> 
> Many people treat polymorphism as identical to inheritance. However, polymorphism is a broader concept: it refers to code that can work with data of multiple types. With inheritance, those types are subclasses.
> 
> **Rust uses generics** to abstract over different types, and **trait bounds** to specify what those types must provide. This is called *bounded parametric polymorphism*.

### Why Rust Avoids Inheritance

Rust chooses different trade-offs by omitting traditional inheritance. 

- Inheritance often encourages sharing *more* code than necessary. Subclasses inherit everything from a parent class, even characteristics they do not need. This makes program designs less flexible.
- Inheritance can lead to bugs if a subclass inherits methods that do not make sense for it or cause runtime errors.
- Many languages allow only *single inheritance* (a subclass can inherit from only one parent class), which further restricts design flexibility.

Instead of inheritance, **Rust uses trait objects** to achieve runtime polymorphism. Let's look at how trait objects work next.
