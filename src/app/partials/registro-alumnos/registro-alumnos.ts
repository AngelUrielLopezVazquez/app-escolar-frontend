import { Component, inject, Input, OnInit } from '@angular/core';
import { Location } from '@angular/common';
import { DateAdapter, MAT_DATE_LOCALE, provideNativeDateAdapter } from '@angular/material/core';
import { SHARED_IMPORTS } from '../../shared/shared.imports';
import { AlumnosService } from '../../services/alumnos-service';
import { AuthService } from '../../services/auth-service';
import { NotificationService } from '../../services/tools/notification-service';
import { mensajeError } from '../../shared/mensaje-error';
import { AdaptadorFechaEs, FORMATOS_FECHA_ES } from '../../shared/adaptador-fecha-es';
import { formatearFecha, soloLetras } from '../../shared/utils-formulario';
import { DatosEnvioAlumno, ErroresFormulario, RegistroAlumno } from '../../interfaces/usuarios.interfaces';

@Component({
  selector: 'app-registro-alumnos',
  imports: [...SHARED_IMPORTS],
  providers: [
    provideNativeDateAdapter(FORMATOS_FECHA_ES),
    { provide: DateAdapter, useClass: AdaptadorFechaEs },
    { provide: MAT_DATE_LOCALE, useValue: 'es-MX' },
  ],
  templateUrl: './registro-alumnos.html',
  styleUrl: './registro-alumnos.scss',
})
export class RegistroAlumnos implements OnInit {
  @Input() rol: string = '';
  // Modo edición: el formulario se llena con los datos del alumno con id "idUser"
  @Input() editar: boolean = false;
  @Input() idUser: number = 0;

  private location = inject(Location);
  private alumnosService = inject(AlumnosService);
  private authService = inject(AuthService);
  private notificationService = inject(NotificationService);

  public alumno: RegistroAlumno = this.alumnosService.esquemaAlumno();
  public errors: ErroresFormulario = {};
  // Evita envíos duplicados y deshabilita el formulario mientras se cargan los datos
  public enviando: boolean = false;
  public cargando: boolean = false;

  // Variables para el campo de contraseña
  public hide_1: boolean = false;
  public hide_2: boolean = false;
  public inputType_1: string = 'password';
  public inputType_2: string = 'password';

  // La fecha de nacimiento no puede ser futura
  public maxDate: Date = new Date();

  ngOnInit(): void {
    this.alumno.rol = this.rol || 'alumno';

    if (this.editar) {
      this.cargarAlumno();
    }
  }

  public regresar(): void {
    this.location.back();
  }

  public showPassword(): void {
    this.inputType_1 = this.hide_1 ? 'password' : 'text';
    this.hide_1 = !this.hide_1;
  }

  public showPwdConfirmar(): void {
    this.inputType_2 = this.hide_2 ? 'password' : 'text';
    this.hide_2 = !this.hide_2;
  }

  public registrar(): void {
    this.errors = this.alumnosService.validarAlumno(this.alumno, false);

    if (Object.keys(this.errors).length > 0) {
      return;
    }

    this.enviando = true;
    this.alumnosService.registrarAlumno(this.datosEnvio()).subscribe({
      next: () => {
        this.enviando = false;
        this.notificationService.success('Alumno registrado correctamente');
        this.regresar();
      },
      error: (error) => {
        this.enviando = false;
        this.notificationService.error(mensajeError(error, 'Error al registrar el alumno'));
      }
    });
  }

  public actualizar(): void {
    this.errors = this.alumnosService.validarAlumno(this.alumno, true);

    if (Object.keys(this.errors).length > 0) {
      return;
    }

    this.enviando = true;
    this.alumnosService.actualizarAlumno(this.datosEnvio()).subscribe({
      next: () => {
        this.enviando = false;
        // Si el alumno editó su propio perfil, se refresca el nombre mostrado en la sesión
        if (this.alumno.email === this.authService.getUserEmail()) {
          this.authService.actualizarNombreSesion(this.alumno.first_name, this.alumno.last_name);
        }
        this.notificationService.success('Alumno actualizado correctamente');
        this.regresar();
      },
      error: (error) => {
        this.enviando = false;
        this.notificationService.error(mensajeError(error, 'Error al actualizar el alumno'));
      }
    });
  }

  public soloLetras = soloLetras;

  // Obtiene los datos del alumno por su id y los muestra en el formulario
  private cargarAlumno(): void {
    this.cargando = true;
    this.alumnosService.obtenerAlumnoPorID(this.idUser).subscribe({
      next: (response) => {
        this.cargando = false;

        // Un alumno solo puede editar su propio registro; el backend lo valida también
        if (this.authService.isStudent() && response.user.id !== Number(this.authService.getUserId())) {
          this.notificationService.error('No tienes permisos para editar este alumno');
          this.regresar();
          return;
        }

        this.alumno = this.alumnosService.alumnoAFormulario(response);
      },
      error: (error) => {
        this.cargando = false;
        this.notificationService.error(mensajeError(error, 'No se pudieron obtener los datos del alumno'));
        this.regresar();
      }
    });
  }

  // El backend espera la fecha como YYYY-MM-DD; la validación garantiza que no es nula
  private datosEnvio(): DatosEnvioAlumno {
    return {
      ...this.alumno,
      rol: this.rol || 'alumno',
      fecha_nacimiento: formatearFecha(this.alumno.fecha_nacimiento as Date),
    };
  }
}
