"""Pruebas de regresión para las políticas de asignación de memoria."""

import unittest

from memoria.engine import ALGORITMOS, simular_memoria


class NextFitTests(unittest.TestCase):
    def test_next_fit_is_available(self):
        self.assertIn("NEXT_FIT", ALGORITMOS)

    def test_next_fit_fixed_partitions_continues_after_last_partition(self):
        procesos = [
            {"pid": "P1", "llegada": 0, "tamano": 5, "permanencia": 2},
            {"pid": "P2", "llegada": 0, "tamano": 15, "permanencia": 10},
            {"pid": "P3", "llegada": 2, "tamano": 5, "permanencia": 2},
            {"pid": "P4", "llegada": 4, "tamano": 5, "permanencia": 2},
        ]
        resultado = simular_memoria(
            procesos=procesos,
            modalidad="fija",
            memoria_total=61,
            memoria_so=1,
            particiones=[10, 20, 30],
            algoritmo="NEXT_FIT",
        )
        asignacion_p3 = next(
            evento for evento in resultado["eventos"]
            if evento["tipo"] == "asignacion" and evento["pid"] == "P3"
        )
        self.assertIn("Partición: 3", asignacion_p3["mensaje"])
        asignacion_p4 = next(
            evento for evento in resultado["eventos"]
            if evento["tipo"] == "asignacion" and evento["pid"] == "P4"
        )
        self.assertIn("Partición: 1", asignacion_p4["mensaje"])
        self.assertTrue(any("Next Fit continuará" in e["mensaje"] for e in resultado["eventos"]))

        resultado_first_fit = simular_memoria(
            procesos=procesos,
            modalidad="fija",
            memoria_total=61,
            memoria_so=1,
            particiones=[10, 20, 30],
            algoritmo="FIRST_FIT",
        )
        asignacion_p3_first_fit = next(
            evento for evento in resultado_first_fit["eventos"]
            if evento["tipo"] == "asignacion" and evento["pid"] == "P3"
        )
        self.assertIn("Partición: 1", asignacion_p3_first_fit["mensaje"])

    def test_next_fit_dynamic_search_starts_after_previous_allocation(self):
        procesos = [
            {"pid": "P1", "llegada": 0, "tamano": 20, "permanencia": 2},
            {"pid": "P2", "llegada": 0, "tamano": 20, "permanencia": 10},
            {"pid": "P3", "llegada": 0, "tamano": 20, "permanencia": 10},
            {"pid": "P4", "llegada": 0, "tamano": 20, "permanencia": 2},
            {"pid": "P5", "llegada": 2, "tamano": 15, "permanencia": 2},
            {"pid": "P6", "llegada": 4, "tamano": 15, "permanencia": 2},
        ]
        resultado = simular_memoria(
            procesos=procesos,
            modalidad="dinamica",
            memoria_total=101,
            memoria_so=1,
            algoritmo="NEXT_FIT",
        )
        snapshot_t2 = next(s for s in resultado["snapshots"] if s["tiempo"] == 2)
        bloque_p5 = next(b for b in snapshot_t2["bloques"] if b.get("pid") == "P5")
        self.assertEqual(bloque_p5["inicio"], 81)
        self.assertEqual(bloque_p5["tamano"], 15)
        snapshot_t4 = next(s for s in resultado["snapshots"] if s["tiempo"] == 4)
        bloque_p6 = next(b for b in snapshot_t4["bloques"] if b.get("pid") == "P6")
        self.assertEqual(bloque_p6["inicio"], 1)

        resultado_first_fit = simular_memoria(
            procesos=procesos,
            modalidad="dinamica",
            memoria_total=101,
            memoria_so=1,
            algoritmo="FIRST_FIT",
        )
        snapshot_first_fit_t2 = next(
            s for s in resultado_first_fit["snapshots"] if s["tiempo"] == 2
        )
        bloque_p5_first_fit = next(
            b for b in snapshot_first_fit_t2["bloques"] if b.get("pid") == "P5"
        )
        self.assertEqual(bloque_p5_first_fit["inicio"], 1)

    def test_all_four_policies_run_in_fixed_and_dynamic_modes(self):
        procesos = [
            {"pid": "P1", "llegada": 0, "tamano": 10, "permanencia": 2},
            {"pid": "P2", "llegada": 1, "tamano": 15, "permanencia": 3},
        ]
        for algoritmo in ALGORITMOS:
            with self.subTest(algoritmo=algoritmo, modalidad="fija"):
                resultado = simular_memoria(
                    procesos, "fija", 41, 1, [20, 20], algoritmo
                )
                self.assertEqual(len(resultado["procesos"]), 2)
                self.assertGreaterEqual(len(resultado["snapshots"]), 1)
            with self.subTest(algoritmo=algoritmo, modalidad="dinamica"):
                resultado = simular_memoria(
                    procesos, "dinamica", 41, 1, None, algoritmo
                )
                self.assertEqual(len(resultado["procesos"]), 2)
                self.assertGreaterEqual(len(resultado["snapshots"]), 1)


if __name__ == "__main__":
    unittest.main()
