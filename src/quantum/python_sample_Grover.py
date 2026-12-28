# ============================================================
# GROVER'S SEARCH ALGORITHM
# Type 1: Without Qiskit
# Type 2: With Qiskit
# ============================================================


# ============================================================
# TYPE 1 — WITHOUT QISKIT
# Simple state-vector simulation using NumPy
# ============================================================

import numpy as np

print("=" * 60)
print("TYPE 1: GROVER WITHOUT QISKIT")
print("=" * 60)

# Number of possible states
N = 16

# Target state
target = 11

# Number of Grover iterations
iterations = 3

# ------------------------------------------------------------
# Create equal superposition
# ------------------------------------------------------------

# Initially all states have equal amplitude
state = np.ones(N) / np.sqrt(N)


# ------------------------------------------------------------
# Oracle
# ------------------------------------------------------------

def oracle(state, target):
    # Flip the phase of the target state
    state[target] *= -1

    return state


# ------------------------------------------------------------
# Diffusion operator
# ------------------------------------------------------------

def diffusion(state):
    # Calculate average amplitude
    mean = np.mean(state)

    # Inversion about the mean
    state = 2 * mean - state

    return state


# ------------------------------------------------------------
# Grover iterations
# ------------------------------------------------------------

for i in range(iterations):

    # Oracle marks the target
    state = oracle(state, target)

    # Diffusion amplifies the target
    state = diffusion(state)

    probability = abs(state[target]) ** 2

    print(
        f"Iteration {i + 1}: "
        f"Target probability = {probability * 100:.2f}%"
    )


# ------------------------------------------------------------
# Final measurement probabilities
# ------------------------------------------------------------

probabilities = abs(state) ** 2

print("\nFinal probabilities:")

for i, probability in enumerate(probabilities):
    print(
        f"State {i:2d}: "
        f"{probability * 100:.2f}%"
    )

print("\nMost probable state:", np.argmax(probabilities))


# ============================================================
# TYPE 2 — WITH QISKIT
# Actual quantum circuit simulation
# ============================================================

print("\n")
print("=" * 60)
print("TYPE 2: GROVER WITH QISKIT")
print("=" * 60)

from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator


# ------------------------------------------------------------
# Configuration
# ------------------------------------------------------------

n = 4
target = 11
iterations = 3

# Convert target number to binary
target_bits = format(target, f"0{n}b")

print("Target:", target)
print("Binary:", target_bits)


# ------------------------------------------------------------
# Create quantum circuit
# ------------------------------------------------------------

qc = QuantumCircuit(n, n)


# ------------------------------------------------------------
# Step 1 — Create superposition
# ------------------------------------------------------------

qc.h(range(n))


# ------------------------------------------------------------
# Step 2 — Grover iterations
# ------------------------------------------------------------

for _ in range(iterations):

    # ========================================================
    # ORACLE
    # ========================================================

    # Convert target state to |1111>
    for q, bit in enumerate(reversed(target_bits)):

        if bit == "0":
            qc.x(q)

    # Multi-controlled Z
    qc.h(n - 1)

    qc.mcx(
        list(range(n - 1)),
        n - 1
    )

    qc.h(n - 1)

    # Undo X gates
    for q, bit in enumerate(reversed(target_bits)):

        if bit == "0":
            qc.x(q)


    # ========================================================
    # DIFFUSION OPERATOR
    # ========================================================

    # H gates
    qc.h(range(n))

    # X gates
    qc.x(range(n))

    # Multi-controlled Z
    qc.h(n - 1)

    qc.mcx(
        list(range(n - 1)),
        n - 1
    )

    qc.h(n - 1)

    # Undo X gates
    qc.x(range(n))

    # H gates
    qc.h(range(n))


# ------------------------------------------------------------
# Step 3 — Measurement
# ------------------------------------------------------------

qc.measure(
    range(n),
    range(n)
)


# ------------------------------------------------------------
# Run circuit on simulator
# ------------------------------------------------------------

simulator = AerSimulator()

result = simulator.run(
    qc,
    shots=1024
).result()


# Get measurement results
counts = result.get_counts()


print("\nMeasurement results:")

for state, count in sorted(counts.items()):
    print(
        f"{state}: {count} shots"
    )


# ------------------------------------------------------------
# Most frequently measured state
# ------------------------------------------------------------

most_common = max(
    counts,
    key=counts.get
)

print(
    "\nMost frequently measured state:",
    most_common
)


# ------------------------------------------------------------
# Display circuit
# ------------------------------------------------------------

print("\nQuantum Circuit:\n")

print(qc.draw())