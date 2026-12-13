package com.g14.capitalhumano.entity;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

import jakarta.persistence.*;

@Entity 
@Table(name = "cuestionario")
@Getter 
@Setter 
@NoArgsConstructor

public class Cuestionario {
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_cuestionario")
    private Integer idCuestionario;

    @Column(nullable = false, length = 100)
    private String clave;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private EstadoCuestionario estado;

    @Column(name = "fecha_hora_inicio")
    private LocalDateTime fechaHoraInicio;

    @Column(name = "fecha_hora_fin")
    private LocalDateTime fechaHoraFin;

    @Column(name = "fecha_hora_ultimo_ingreso")
    private LocalDateTime fechaHoraUltimoIngreso;

    @Column(name = "cantidad_accesos", nullable = false)
    private Integer cantidadAccesos = 0;

    @Column(name = "maximo_accesos")
    private Integer maximoAccesos;

    @Column(name = "tiempo_maximo")
    private Integer tiempoMaximo;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "nro_candidato", nullable = false)
    private Candidato candidato;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(
	        name = "id_evaluacion",
		        nullable = false
		   )
	private Evaluacion evaluacion;

    // Patrón Builder: permite crear un Cuestionario cargando solo los datos necesarios.
    public static Builder builder() {
        return new Builder();
    }

    public static class Builder {

        private final Cuestionario cuestionario = new Cuestionario();

        public Builder idCuestionario(Integer idCuestionario) {
            cuestionario.idCuestionario = idCuestionario;
            return this;
        }

        public Builder clave(String clave) {
            cuestionario.clave = clave;
            return this;
        }

        public Builder estado(EstadoCuestionario estado) {
            cuestionario.estado = estado;
            return this;
        }

        public Builder fechaHoraInicio(LocalDateTime fechaHoraInicio) {
            cuestionario.fechaHoraInicio = fechaHoraInicio;
            return this;
        }

        public Builder fechaHoraFin(LocalDateTime fechaHoraFin) {
            cuestionario.fechaHoraFin = fechaHoraFin;
            return this;
        }

        public Builder fechaHoraUltimoIngreso(LocalDateTime fechaHoraUltimoIngreso) {
            cuestionario.fechaHoraUltimoIngreso = fechaHoraUltimoIngreso;
            return this;
        }

        public Builder cantidadAccesos(Integer cantidadAccesos) {
            cuestionario.cantidadAccesos = cantidadAccesos;
            return this;
        }

        public Builder maximoAccesos(Integer maximoAccesos) {
            cuestionario.maximoAccesos = maximoAccesos;
            return this;
        }

        public Builder tiempoMaximo(Integer tiempoMaximo) {
            cuestionario.tiempoMaximo = tiempoMaximo;
            return this;
        }

        public Builder candidato(Candidato candidato) {
            cuestionario.candidato = candidato;
            return this;
        }

        public Builder evaluacion(Evaluacion evaluacion) {
            cuestionario.evaluacion = evaluacion;
            return this;
        }

        public Cuestionario build() {
            return cuestionario;
        }
    }
}
